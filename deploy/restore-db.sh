#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <path-to.dump>" >&2
  echo "Replaces the data in POSTGRES_DB and keeps the previous database under another name." >&2
  exit 1
fi

DUMP_PATH="$1"
if [[ ! -f "$DUMP_PATH" ]]; then
  echo "dump not found: $DUMP_PATH" >&2
  exit 1
fi

# Every run uses the same side database, so two runs at once would undo each other.
exec 9<"$ROOT"
if ! flock -n 9; then
  echo "another restore-db.sh is running" >&2
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "missing .env in $ROOT" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

: "${POSTGRES_USER:?POSTGRES_USER missing in .env}"
: "${POSTGRES_DB:?POSTGRES_DB missing in .env}"

# The names below go into SQL unquoted and must fit in 63 bytes: the longest adds 26 characters.
if [[ ! "$POSTGRES_DB" =~ ^[a-z_][a-z0-9_]{0,36}$ ]]; then
  echo "POSTGRES_DB must be a lowercase identifier of at most 37 characters: $POSTGRES_DB" >&2
  exit 1
fi

COMPOSE_CMD=${COMPOSE_CMD:-docker compose}
STAMP="$(date -u +%Y%m%d_%H%M%S)"
RESTORE_DB="${POSTGRES_DB}_restore"
PREVIOUS_DB="${POSTGRES_DB}_before_${STAMP}"
DISCARDED_DB="${POSTGRES_DB}_discarded_${STAMP}"
SWAP_APPLICATION="restore_db_swap"

in_postgres() {
  $COMPOSE_CMD exec -T \
    -e "PGOPTIONS=-c client_min_messages=warning -c lock_timeout=10s" \
    postgres "$@"
}

# Sets SQL_VALUE from a query in database $1. A failed query ends the run,
# so it never reads as an answer about production.
read_sql_value() {
  if ! SQL_VALUE="$(in_postgres psql -X -q -tA -U "$POSTGRES_USER" -d "$1" -v ON_ERROR_STOP=1 -c "$2")"; then
    echo "query failed in $1: $2" >&2
    exit 1
  fi
}

# Sets SQL_VALUE to the migration revision of database $1, or to "none" when it has no alembic_version.
read_migration_revision() {
  read_sql_value "$1" "SELECT to_regclass('public.alembic_version') IS NOT NULL"
  if [[ "$SQL_VALUE" == f ]]; then
    SQL_VALUE=none
    return
  fi
  read_sql_value "$1" "SELECT coalesce(string_agg(version_num, ',' ORDER BY version_num), 'empty') FROM alembic_version"
}

# A backend in a restart loop counts as up: Docker would start it again during the swap.
backend_is_up() {
  local container_ids
  if ! container_ids="$($COMPOSE_CMD ps --status running --status restarting -q backend)"; then
    echo "docker compose ps failed" >&2
    exit 1
  fi
  [[ -n "$container_ids" ]]
}

database_exists() {
  read_sql_value postgres "SELECT count(*) FROM pg_database WHERE datname = '$1'"
  [[ "$SQL_VALUE" == 1 ]]
}

swap_session_is_open() {
  read_sql_value postgres "SELECT count(*) FROM pg_stat_activity WHERE application_name = '$SWAP_APPLICATION'"
  [[ "$SQL_VALUE" != 0 ]]
}

drop_restore_db() {
  in_postgres dropdb -U "$POSTGRES_USER" --if-exists --force "$RESTORE_DB"
}

# Unlike CREATE and DROP DATABASE, RENAME runs inside a transaction, so both renames commit
# together or not at all. A rename fails while another session is connected to that database.
swap_databases() {
  printf 'BEGIN;\nALTER DATABASE %s RENAME TO %s;\nALTER DATABASE %s RENAME TO %s;\nCOMMIT;\n' \
    "$POSTGRES_DB" "$PREVIOUS_DB" "$RESTORE_DB" "$POSTGRES_DB" |
    in_postgres psql -X -q -U "$POSTGRES_USER" -v ON_ERROR_STOP=1 \
      -d "dbname=postgres application_name=$SWAP_APPLICATION"
}

# An interrupted client leaves the swap's psql running in the container, so its exit code proves nothing.
wait_for_swap_session_to_end() {
  local deadline=$((SECONDS + 60))
  while swap_session_is_open; do
    if ((SECONDS >= deadline)); then
      echo "the swap is still running after 60 s; check pg_database before anything else" >&2
      exit 1
    fi
    sleep 1
  done
}

print_sessions_on_live_db() {
  in_postgres psql -X -U "$POSTGRES_USER" -d postgres -c \
    "SELECT pid, usename, application_name, client_addr, state, backend_start FROM pg_stat_activity WHERE datname = '$POSTGRES_DB'"
}

print_previous_db_commands() {
  echo "the previous data is in database $PREVIOUS_DB; nothing drops it on its own"
  echo "to go back: cd $ROOT && $COMPOSE_CMD stop backend && { $COMPOSE_CMD exec -T postgres psql -U $POSTGRES_USER -d postgres -v ON_ERROR_STOP=1 -1 -c 'ALTER DATABASE $POSTGRES_DB RENAME TO $DISCARDED_DB' -c 'ALTER DATABASE $PREVIOUS_DB RENAME TO $POSTGRES_DB'; $COMPOSE_CMD start backend; }"
  echo "after going back, to drop the restored data: cd $ROOT && $COMPOSE_CMD exec -T postgres dropdb -U $POSTGRES_USER $DISCARDED_DB"
  echo "to drop the previous data: cd $ROOT && $COMPOSE_CMD exec -T postgres dropdb -U $POSTGRES_USER $PREVIOUS_DB"
}

backend_was_up=false
backend_stopped_by_restore=false

# However the run ends, the backend is left as the run found it and the side database is gone.
leave_as_found() {
  local status=0
  if $backend_stopped_by_restore; then
    $COMPOSE_CMD start backend || status=1
  fi
  drop_restore_db || status=1
  return "$status"
}

if backend_is_up; then
  backend_was_up=true
fi

# A run killed before its EXIT trap (SIGKILL, a reboot) leaves its database behind.
drop_restore_db
in_postgres createdb -U "$POSTGRES_USER" "$RESTORE_DB"
trap leave_as_found EXIT

echo "loading $DUMP_PATH into $RESTORE_DB"
in_postgres pg_restore -U "$POSTGRES_USER" -d "$RESTORE_DB" --no-owner \
  --single-transaction --exit-on-error <"$DUMP_PATH"

read_migration_revision "$POSTGRES_DB"
live_revision="$SQL_VALUE"
read_migration_revision "$RESTORE_DB"
dump_revision="$SQL_VALUE"
echo "migration revision: $live_revision in $POSTGRES_DB, $dump_revision in the dump"

if $backend_was_up; then
  echo "stopping backend"
  backend_stopped_by_restore=true
  $COMPOSE_CMD stop backend
fi

echo "swapping: $POSTGRES_DB becomes $PREVIOUS_DB, $RESTORE_DB becomes $POSTGRES_DB"
if ! swap_databases; then
  echo "psql reported an error during the swap; checking whether the swap happened" >&2
  # An interrupted client can return before psql in the container has connected.
  sleep 2
fi
wait_for_swap_session_to_end
if ! database_exists "$PREVIOUS_DB"; then
  echo "the swap did not happen, so $POSTGRES_DB is unchanged; sessions on it now:" >&2
  print_sessions_on_live_db >&2
  exit 1
fi
print_previous_db_commands

if [[ "$dump_revision" != "$live_revision" ]]; then
  # The backend's entrypoint runs alembic upgrade head, which would migrate the restored data again.
  backend_stopped_by_restore=false
  echo "the backend stays stopped: the dump is at migration $dump_revision, the replaced database was at $live_revision"
  echo "if the deployed code's newest migration is $dump_revision, start it: cd $ROOT && $COMPOSE_CMD start backend"
  echo "otherwise deploy the code that matches $dump_revision; deploy.sh starts the backend"
elif $backend_was_up; then
  echo "starting backend"
  $COMPOSE_CMD start backend
  backend_stopped_by_restore=false
else
  echo "the backend was not running before the restore and stays stopped; to start it: cd $ROOT && $COMPOSE_CMD start backend"
fi
echo "restore complete"
