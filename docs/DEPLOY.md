# Deploy

How the production host is updated, backed up, and restored. The host keeps a git checkout in `/opt/sudoku` and never holds hand-edited code.

## Deploying

Commit and push, wait for CI, then run on the host:

```bash
cd /opt/sudoku && ./deploy/deploy.sh
```

`deploy.sh` stops before the pull when the checkout has local changes. It pulls fast-forward only, then stops unless the checkout equals `origin/main`: `git pull --ff-only` alone exits 0 when the host has a commit of its own. It builds the images while the old containers still serve, takes a database backup, and starts the new containers. The backend runs `alembic upgrade head` before uvicorn, so the backup comes right before the migrations. The script waits until postgres, backend, and frontend report healthy.

bash reads a script while it runs. When a commit changes `deploy.sh` itself, run `git pull --ff-only` first, then `deploy.sh`.

Keep a deploy clear of the nightly backup at 03:30 UTC. When a migration rewrites a table, a `pg_dump` that waited for the migration's lock reads that table as empty and still exits with 0: [the copy off the server](#off-the-server) of that night would hold an empty table and report success.

## Undoing a deploy

Revert the bad commits and push: the host deploys only `origin/main`. What else it takes depends on whether the bad deploy ran a migration, that is, added a file under `backend/alembic/versions`.

Without a migration, `deploy.sh` with the revert is the whole undo, unless the bad release damaged data: then the data goes back too, in the order below.

With a migration, the old code cannot start on the migrated database, because alembic does not know the newer revision, and the new code would migrate restored data again. So the data goes back first, with the backend stopped, and the revert is deployed after it:

1. Push the revert and wait for CI. The bad release keeps serving meanwhile.
2. Stop the backend, so nothing writes while the data goes back:

   ```bash
   cd /opt/sudoku && docker compose stop backend
   ```

3. Restore the dump that the bad deploy took right before its migration. The deploy's output names it on the line `wrote /opt/sudoku/backups/sudoku-<stamp>.dump`. Without that output, take the newest dump older than the backend container, which the bad deploy created right after its dump: `docker inspect --format '{{.Created}}' sudoku-backend-1` prints that time in UTC, like the dump names. A later dump may already hold the migration, an earlier one misses data. The backend stays stopped.

   ```bash
   cd /opt/sudoku && ./deploy/restore-db.sh backups/sudoku-<stamp>.dump
   ```

4. Run `deploy.sh`. It pulls the revert, builds the old code, takes a dump of the restored data, and starts the backend.

Keep this order. A revert deployed before the restore takes its own dump, which already holds the migration, and `restore-db.sh` compares the dump with the live database, not with the deployed code. Data written between the bad deploy and step 2 stays only in `sudoku_before_<restore time>`: nothing merges it back. If step 2 is skipped, `restore-db.sh` still leaves the backend stopped, because the dump's migration revision differs from the live database's.

`alembic downgrade` is not the way back. Six of the 25 migrations have an empty `downgrade()`, because the data they delete or reshape cannot be put back ([DECISIONS.md](DECISIONS.md)), and only migrations `023` and `025` have a tested downgrade.

## Backups

There are two copies. A dump on the host makes a deploy reversible. A copy off the server survives the loss of the host.

### On the host, before every deploy

`deploy.sh` runs `backup-db.sh` right before the migrations: `pg_dump` in custom format to `backups/sudoku-<stamp>.dump.partial`. `pg_restore` then reads the whole file, and only a dump that reads in full is renamed to `backups/sudoku-<stamp>.dump`. A dump that fails or ends early is deleted, and the deploy stops before the new containers start. A `.partial` file that a killed run left behind is removed by the next run. After each dump, `prune_backups.py` keeps every dump of the last 7 days, then the newest dump of each of the last 4 weeks and of each of the last 6 months that have one. It runs only after a new dump is checked and renamed, so a failed dump never costs an old one. `.env` is not copied next to the dumps.

### Off the server

`server-backup` makes this copy with restic. It is a separate tool installed on the host. Its code lives in a private repository, not in this one: the reasons are in [DECISIONS.md](DECISIONS.md#off-server-backups). It runs from two systemd timers and reads [`deploy/backup.toml`](../deploy/backup.toml) from the checkout at every run. The schedule also lives in the timers, so a new schedule is live only after the tool writes its units again.

| When (UTC) | Timer | What it does |
|---|---|---|
| daily 03:30 | `sudoku-backup.timer` | takes one snapshot of the database and one of `.env`, then applies the retention |
| Sunday 04:00 | `sudoku-backup-check.timer` | runs `restic check`, restores the newest dump into a throwaway container, and counts the rows of `alembic_version` and `users`; an empty table fails the check |

- **What is copied.** A plain SQL dump of the `sudoku` database, stored as `/sudoku.sql`, and the production `/opt/sudoku/.env`. The dump goes from `pg_dump` straight into restic and is never written to the host's disk. The database is the only persistent state: the application stores no files.
- **Where.** A restic repository in Backblaze B2, bucket `murik-sudoku`, region EU Central. restic encrypts on the host, before upload.
- **Retention.** Every snapshot of the last 2 days, then 7 daily, 4 weekly, and 6 monthly.
- **Alerts.** Each job reports to a monitor outside the host. A failed run, or a run that did not happen, reaches the owner.
- **Secrets.** The restic password and the B2 application key are in `/etc/sudoku/backup.env` on the host, mode `600`, owner root, and in the owner's password manager. They are not in this repository and not in the copy.
- **Not copied.** The dumps on the host and `/etc/sudoku/backup.env`. Code and images come from git.

Restore drill: 2026-12-06. The copy was read on a workstation with restic alone and the values from the password manager, loaded into an empty database, and compared with production. All 8 tables matched by row count and row checksum, and `.env` matched by SHA-256.

## Restoring

Both ways replace the data in the database.

### From a dump on the host

`restore-db.sh` never loads into the live database. It loads the dump into a new database, `sudoku_restore`, in one transaction: a dump that does not load leaves production untouched, and a running backend keeps serving meanwhile. Then it stops the backend if it was up (running, or in a restart loop that Docker would resume), renames `sudoku` to `sudoku_before_<restore time>` and `sudoku_restore` to `sudoku` in one transaction, and starts the backend again when the migration check below allows it. A backend that was stopped before the run stays stopped. The restore time is UTC, in the form `20261214_003406`.

```bash
cd /opt/sudoku && ./deploy/restore-db.sh backups/sudoku-<stamp>.dump
```

The backend starts again only when the dump has the same migration revision as the database it replaces. Otherwise it stays stopped, even if it was up: its entrypoint runs `alembic upgrade head` and would migrate the restored data to the newest migration of the deployed code. The script prints both revisions and what to run next; [Undoing a deploy](#undoing-a-deploy) relies on this.

A rename fails while another session is connected to the database: the nightly backup at 03:30 UTC, an open psql, or a client on the published port. Then neither name changes, the backend is left as the script found it, the script lists the sessions on `sudoku`, and the restore can run again once they are gone. The script reads the outcome of the swap from `pg_database`, not from the exit code of psql, so an interrupted client does not hide a swap that went through. One restore runs at a time, and a `sudoku_restore` left by a killed run is dropped by the next one.

The previous data stays in `sudoku_before_<restore time>`: nothing drops it on its own, and the copy off the server does not include it. The script prints the command that swaps it back, which starts the backend whether or not the swap back succeeds, and the commands that drop either copy. The new `sudoku` is a plain `createdb`, so settings, grants, a comment or a connection limit set on the database itself stay with `sudoku_before_<restore time>`. Production has none.

### From the copy off the server

The copy is an ordinary restic repository, so restic alone restores it, from any machine: neither the host nor `server-backup` is needed. The drill used restic 0.20. A restore takes four values from the password manager: the repository address, the restic password, and the keyID and applicationKey of the B2 key. Without the restic password nothing can read the copy.

The commands run on a workstation, in zsh on macOS. `<host>` is the SSH name of the server.

**Values.** The address is not a secret: it repeats `deploy/backup.toml`.

```bash
export RESTIC_REPOSITORY='s3:https://s3.eu-central-003.backblazeb2.com/murik-sudoku'
```

Each secret is entered hidden: copy it, run the command, paste, press Enter. The value stays off the screen and out of the shell history. The command clears the clipboard, also after Ctrl-C.

```zsh
{ read -rs 'RESTIC_PASSWORD?restic password: ' && export RESTIC_PASSWORD; } always { pbcopy < /dev/null; echo; }
```

```zsh
{ read -rs 'AWS_ACCESS_KEY_ID?keyID: ' && export AWS_ACCESS_KEY_ID; } always { pbcopy < /dev/null; echo; }
```

```zsh
{ read -rs 'AWS_SECRET_ACCESS_KEY?applicationKey: ' && export AWS_SECRET_ACCESS_KEY; } always { pbcopy < /dev/null; echo; }
```

**Snapshots.** `db` snapshots hold `/sudoku.sql`, `files` snapshots hold `/opt/sudoku/.env`. Every command uses `--no-lock`: an interrupted read then leaves no lock for the nightly job to fail on. Pick snapshots by ID, not `latest`: the host may write a new one while the restore runs.

```bash
restic snapshots --no-lock --host sudoku
```

**Database.** The dump loads only into an empty database, in one transaction. Keep the restore clear of the nightly backup at 03:30 UTC: until the load commits, every other session sees an empty database, and a backup taken then is a successful copy of nothing. On the running host, stop the backend, take a dump, and recreate the database. The backend stops first, so the dump holds every write:

```bash
cd /opt/sudoku && docker compose stop backend && ./deploy/backup-db.sh && docker compose exec -T postgres dropdb -U sudoku sudoku && docker compose exec -T postgres createdb -U sudoku sudoku
```

If the command stops before the database is dropped, the data is untouched: `docker compose start backend` brings the application back.

On a new host, restore `.env` first, then start postgres alone. The backend would run the migrations and create the tables before the load.

```bash
cd /opt/sudoku && docker compose up -d postgres
```

Then load from the workstation. `COMMIT` is sent only after restic has delivered the whole dump, so a broken stream leaves the database empty. Success is the last line `LOADED`. `VERBOSITY=sqlstate` keeps row data out of error messages.

```bash
{ echo 'BEGIN;'; restic dump --no-lock --quiet <db snapshot id> /sudoku.sql && printf 'COMMIT;\n\\echo LOADED\n'; } | ssh <host> docker exec -i sudoku-postgres-1 psql -X -q -U sudoku -d sudoku -v ON_ERROR_STOP=1 -v VERBOSITY=sqlstate
```

Start the application: `docker compose start backend` on the running host, `./deploy/deploy.sh` on a new one. If the load cannot be finished on the running host, `restore-db.sh` with the dump just taken brings the previous data back. It needs a database named `sudoku`: if `dropdb` succeeded and `createdb` did not, run `docker compose exec -T postgres createdb -U sudoku sudoku` first. The backend stays stopped until you start it.

**`.env`.** The file goes to the host under a temporary name with mode `600` and replaces the live one only after its SHA-256 matches the snapshot. Its content never reaches the screen or the workstation's disk. Each step names its own success: a hash, `SENT`, `REPLACED`. Without it, stop: restic did not deliver the file.

The hash in the snapshot:

```bash
sha=$(set -o pipefail; restic dump --no-lock --quiet <files snapshot id> /opt/sudoku/.env | shasum -a 256) && echo $sha
```

The file, to the host:

```bash
(set -o pipefail; restic dump --no-lock --quiet <files snapshot id> /opt/sudoku/.env | ssh <host> 'umask 077 && cat > /opt/sudoku/.env.restored') && echo SENT
```

The hash on the host must equal the first one:

```bash
ssh <host> sha256sum /opt/sudoku/.env.restored
```

Then into place:

```bash
ssh <host> 'test -s /opt/sudoku/.env.restored && mv /opt/sudoku/.env.restored /opt/sudoku/.env && echo REPLACED'
```

When a step fails or the hashes differ, do not move the file into place. Remove it before a retry: it holds the secrets.

```bash
ssh <host> rm -f /opt/sudoku/.env.restored
```

**After.** Close the terminal window or drop the values:

```bash
unset RESTIC_REPOSITORY RESTIC_PASSWORD AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
```

Replacing a lost host has not been rehearsed: the drill covered reading the copy and loading it into an empty database. A new host also needs Docker, the reverse proxy, and this checkout in `/opt/sudoku`, which this document does not cover.
