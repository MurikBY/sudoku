# Decisions

Each section is one choice: what the code does, why, and what it costs. How a puzzle is rated and generated is in [ENGINE.md](ENGINE.md). Trust boundaries are in [SECURITY.md](SECURITY.md).

## Pre-generated puzzles

**Decision.** Starting a game or a party takes a row from `puzzle_pool` and deletes it. A lesson and an analysis do not. One worker process refills each difficulty to `PUZZLE_POOL_TARGET_SIZE` (50). The loop wakes every `PUZZLE_POOL_REFILL_INTERVAL_SECONDS` (30), and a take schedules the same refill. The process is started with `spawn`, one worker, `nice` 10. The API process does not generate. An empty difficulty answers HTTP 503: "No puzzles ready for this difficulty. Try again in a couple of minutes."

**Why.** Generating on request makes the player wait. On the serving host, medium generation takes about 0.9 s and hard generation about 1 s. The benchmark is in [ENGINE.md](ENGINE.md). The pool returns a stored row.

Refill is a process, not `asyncio.to_thread`. A thread shares the GIL with the event loop, so generation there stalls the API.

**Trade-off.** The pool can be empty, and the player waits for the next successful refill. A failed generation is not run inside the API process. `refill_one` tries three times and then raises. `ensure_stock` logs that and stops the difficulty for the current pass. One worker refills the difficulties one after another.

## Party lobby

**Decision.** While a lobby is waiting, the client holds a WebSocket and also polls `fetchCurrentParty` every 1500 ms.

**Why.** The socket is `/api/ws/parties/{id}`. The client first asks for a ticket. `consume` removes it, so it works once, and it expires after 30 seconds. The socket pushes `members`, `started`, and `cancelled`. Start sends each player their own game id. `onclose` clears the socket reference and does not open another.

The poll is the recovery. A dropped socket still learns that the party started, or that a guest's current party is gone, on the next poll.

**Trade-off.** The poll keeps running while the socket is open. A missed push waits up to 1500 ms. There is no reconnect. A broadcast runs inside the request that changed the lobby, so a send that takes longer than 2 seconds drops that socket from the lobby. That client then learns the rest from the poll.

**Rejected: reconnect and poll only while the socket is down.** It would need a backoff, a fresh one-time ticket for every attempt, and a separate path for a start that happened while the socket was down: the snapshot sent on connect carries members and status, not the player's game id. A lobby lives a minute or two, and one `GET /api/parties/current` every 1.5 s per lobby member is cheap. The steady poll is one recovery path that covers every way the socket can drop.

## Move log

**Decision.** `games.events` is a JSONB list on the game row. `current_grid` is the live 81-character board. `notes` and `undo_stack` are separate JSONB columns. `replay_available` is true when `events` is non-empty.

**Why.** Replay and analysis rebuild a position with `replay_events_to_state`, walking a prefix of the log from the puzzle. The grid is only the present. Writers append `set`, `clear`, and `notes`. Undo pops `undo_stack`. When the digit changes, undo appends a new `set` or `clear`, so the log still reaches the restored grid. Restored pencil marks are written to `notes` from the stack entry, and each cell whose marks change gets a `notes` event. A replay of the whole log reaches the board the player sees.

**Trade-off.** Each append rewrites the JSONB value. A long game is one wide row, and replay walks the list in the API process. Undoing a move that cleared peer marks appends one `notes` event per restored cell. Undo goes back at most 200 actions: `undo_stack` keeps the newest 200 entries, each with only the marks its action changed. The log itself stops at 2,000 events, about five times the longest real game; a write past that answers 409 `game_log_full`.

## One device at a time

**Decision.** One play-lock token per user, on the user row, with a 30-second TTL. The client stores it in `localStorage` under `sudoku_play_lock_token` and heartbeats every 4 seconds. Each heartbeat sets the expiry to now plus 30 seconds. Acquiring a different token while one is still inside the TTL fails with "Another device is playing on this account." While the play screen or a live lobby is open, a conflict on the heartbeat, on the 8-second poll, or on becoming visible leaves that screen.

**Why.** A second client should not start play on the same account. `require_play_lock_allows` runs when a game, an analysis, or a lesson is created, and when a party is created, joined, or started. If a lock is active and the token does not match, those calls fail. If no lock is active, they proceed. The home screen disables those actions and says to leave the game on the other device, or wait about 30 seconds.

**Trade-off.** Cell writes, notes, undo, hints, complete, and abandon do not check the token. A second device that already has a game open can still change that board. A client that closes without releasing the lock holds the account until the TTL.

## One process

**Decision.** One API process. The repository has no Redis client.

**Why.** Rows live in Postgres: games, the puzzle pool, the rating archive, and the play-lock columns. A pool take uses `FOR UPDATE SKIP LOCKED`. Everything else is memory in this process:

- `party_ws_hub` holds the open party sockets.
- `party_ws_tickets` holds unused tickets.
- `bot/broadcast.py` holds broadcast drafts: `_awaiting_message_expires`, `_awaiting_confirm`, and `_album_collectors`.
- `puzzle_generator` owns the child worker.
- `pool_take_limit` holds the recent pool-take times. A player's entry stays after they go idle: it is at most six numbers, and every deploy restarts the process.
- `top10_drop_cooldown` holds when each player last got a Top 10 drop message.
- The refill loop is an asyncio task on this process.

**Trade-off.** A second API process would not see the sockets, the tickets, the drafts, the take counters, or the drop cooldown. Two refill loops would both generate. Pool takes would still be safe, because the row lock is in Postgres.

## Deleted rows and the rating archive

**Decision.** Migrations `010`, `011`, `012`, and `014` delete rows, and each `downgrade()` is empty. The deleted games are not personal records and not leaderboard times. Their totals stay in `rating_counter_archive`.

**Why.** `010` deleted every `puzzle_pool` row: those puzzles had been accepted under the previous rater and older givens floors. `012` deleted pooled medium puzzles after the medium band changed. `014` deleted pooled hard puzzles after an XYZ-Wing elimination started requiring the victim to see the pivot as well as both wings. `011` deleted `party_members`, `games`, and `parties`: those games and party results had been rated under the old rules.

Migration `018` creates `rating_counter_archive` and seeds one row per difficulty: `games_started`, `games_completed`, `clean_wins`, and `clean_elapsed_sum`. Later resets add to those rows.

`build_user_stats` reads live `games` only. The Rating summary adds the archive to live scored games (`is_analysis` and `is_lesson` are false), so started games, completed games, clean wins, and the average clean time include it. The average is the combined `clean_elapsed_sum` divided by the combined clean-win count. Best clean wins ranks live `CLEAN_WIN` rows only: completed, no mistakes, no hints, and not an analysis or a lesson. `reset_user_play_data` first leaves a waiting lobby the way the Leave button does, so a hosted lobby is cancelled and the others get `members`. It then folds that player's current scored games into the same archive and deletes the rows. A reset follows the same split.

**Trade-off.** Downgrade cannot restore the games or the old best times. The rating average mixes the archived totals with games played under the current rules. My Stats does not show the archive.

## One technique iterator

**Decision.** The coach and the rating solver share the iterators in `technique_steps.py`. `TECHNIQUES` registers each iterator once.

**Why.** The coach and the rating must use the same technique. One iterator is that technique, so a change cannot update the hint and leave the grade behind. How the scan runs is in [ENGINE.md](ENGINE.md).

**Trade-off.** Editing an iterator changes the grade and the next coach step together.

## Recorded time

**Decision.** The server stores `elapsed_seconds` only when the reported value is at most the age of the game plus 5 seconds. A smaller report does not replace a larger stored value. Moves, notes, undo, and hints carry the time. While the board runs, `PATCH /api/games/{id}` also sends it every 10 seconds and when the page hides or closes, with `keepalive`. That request answers 204 and reads only the timing columns of the row.

**Why.** The client sends the clock. `credit_play_time` rejects a value past `started_at` plus `ELAPSED_TOLERANCE_SECONDS` (5). The bound stops a time the game cannot have lasted. It does not prove the player was fast. A clean win means no mistakes and no hints as the server recorded them. The rest of that boundary is in [SECURITY.md](SECURITY.md).

**Trade-off.** Any client can report a time up to the age of the game. Waiting, or solving off the recorded path, is inside the bound.

## Off-server backups

**Decision.** The copy off the server is made by `server-backup`, a host tool that lives in its own private repository. It runs restic from systemd timers and stores the database and the production `.env` in a Backblaze B2 bucket that only this project uses. This repository holds its config, `deploy/backup.toml`, and nothing else of it. The nightly dump from cron, the weekly encrypted copy sent to Telegram, and the check that the newest dump was fresh were retired on 2026-12-07. `deploy.sh` still takes a dump on the host before the migrations. What is copied, when, and how to restore it is in [DEPLOY.md](DEPLOY.md).

**Why.** The Telegram copy was one dump a week, so losing the host could cost seven days of games, and `.env` was not in it. The freshness alert was sent from the host it watched, so a dead host stayed silent. No job restored a copy to prove that it could be read. Now there is a snapshot every night with a history behind it, a weekly job restores the newest dump into a throwaway database, and a monitor outside the host alerts when a run fails or does not happen. The same tool backs up every project on the host, so the backup code is written and tested once, in its own repository, and a project adds one config file.

**Trade-off.** A restore needs the restic password and the B2 key from the owner's password manager; without the password nothing reads the copy. The backup no longer arrives with a deploy of this repository: a new host needs the tool installed and `/etc/sudoku/backup.env` filled in before anything is copied. The data sits with a third party, encrypted before it leaves the host.

## Dumps kept on the host

**Decision.** `prune_backups.py` keeps the dumps on the host by age, not by count: every dump of the last 7 days, then the newest dump of each of the last 4 weeks and of each of the last 6 months that have one. The rule was written when cron took a dump every night. Since 2026-12-07 only `deploy.sh` writes there, and the rule stayed as it was.

**Why.** A dump on the host exists to undo a deploy, and a bad migration is found within days, so the window that matters is counted in days. Seven days of every dump covers it however many deploys those days hold. An older state comes from the copy off the server, which keeps a nightly history: [DEPLOY.md](DEPLOY.md#off-the-server). Weeks and months are counted among those that have a dump, and pruning runs only after a new dump, so a stretch without deploys deletes nothing.

**Trade-off.** The directory has no upper bound: a week with many deploys keeps every dump of it, about 1 MB each today. The weekly and monthly dumps now fall on deploy dates, and they repeat history that the copy off the server already holds.

**Rejected: keep the newest N dumps.** The usual rule for dumps taken on deploy. A few busy days would use up the count and push out the dump taken before a migration of the same week.

## Back navigation

**Decision.** Every screen except Home shows Telegram's native back arrow (`BackButton`) where the close icon was; Home keeps the close icon. The arrow goes one level up: a game to Home, a lesson to its article, an analysis to its review, a Guide page opened from Settings to Settings. `lib/telegram/backButton.ts` keeps a stack of handlers. Each screen pushes one, from the component that knows the screen's state, and an open dialog pushes another on top; a tap runs the newest. The arrow is shown or hidden once after a commit, so a screen that replaces another does not blink the close icon. The start of the page hides the arrow, since Telegram keeps it across a reload.

**Why.** On Android the system back gesture closed the app in the middle of a game: while the arrow is hidden, Telegram gives the gesture to its own close action, and while it is shown, to the arrow. The headers also had a text `Go home` on the right, built differently on each screen.

**Trade-off.** Leaving the app from inside a game takes two taps: the arrow, then the close icon. Telegram older than Bot API 6.1 (2022) shows no arrow, and there is no fallback: it would keep a second navigation for those clients.

**Rejected: a `Home` text link in the header.** Two ways back that lead to different places, the arrow one level up and the link to Home, in a header that holds one centered title. The Android gesture needs the arrow anyway, so the link could only stand beside it.

**Rejected: fullscreen mode.** It changes the layout of every screen, with content under the status bar and Telegram's overlay controls, and it does not handle the back gesture by itself. It is a change of its own, not part of this one.

## Interface language

**Decision.** The whole Mini App and the bot's messages to players come in English, Belarusian, or Ukrainian, one language per player, picked in Settings. It is `language` in `users.preferences`: `en`, `be`, or `uk`, ISO 639-1 codes, while the screen shows the badges EN, BY, and UA. Everyone starts in English. The Mini App keeps a copy in `localStorage` (`sudoku.language`) only to draw the first frame before `GET /api/users/me/preferences` answers; the server's answer wins. A language picked earlier with the Guide flag (`sudoku.infoGuide.lang`) moves to the server once, and only over the server's English. The texts are our own dictionaries in `frontend/src/content/uiText/`: `en.ts` defines the keys, and the type checker makes `be.ts` and `uk.ts` have each one. A template is a whole sentence with named places, and `fillTemplate` throws when a place has no value or a value has no place.

**Why.** The bot writes to players outside the Mini App, so it must read the language from the server. A copy on the device alone, as the Guide flag kept it, would leave the bot in English and start every new device in English.

**Trade-off.** The server cannot tell English left as the default from English picked on purpose, so a Guide language on an old device replaces an English choice made on another device. A new language is a new dictionary file, the bot's texts, and calendar tables. During a deploy, a client that is still old sends `PUT` without `language` and gets 422 until it reloads.

**Rejected: Telegram's `language_code`.** It is the language of the player's Telegram, often none of the three, and it would choose for the player. Everyone starts in English until they pick.

**Rejected: an i18n library (i18next, react-intl).** A dependency for what three tables and one template function do. Plural forms are not needed: the texts are written without counted nouns.

**Rejected: `Intl` for day and month names.** Belarusian locale data in the iOS WebKit that Telegram uses is not verified. Tables of our own give the same result everywhere and are tested.

## What would change at 100,000 users

`games` is indexed on `user_id`, `party_id`, `share_code`, `is_analysis`, `is_lesson`, and `analysis_source_game_id`. `party_members` is indexed on `user_id` and `game_id` beside its `(party_id, user_id)` key. There is no index on `difficulty` or `status`. A partial index for the rating reads must use the `IS FALSE` form of `SCORED_GAME` in its predicate: PostgreSQL 16 does not match `NOT is_analysis` to the queries.

A player's own stats filter by `user_id`. The rating page does not. `rating_summaries_by_difficulty` counts and sums every scored game, grouped by difficulty, on each read, then adds the archive. The clean-best list groups every clean win of a difficulty by user (`min(elapsed_seconds)`) and then keeps 10 rows. The rank counts every user with a better time, so that grouped set is read even though the page shows 10.

`events` grows on the game row. Each append rewrites the JSONB value. A long game is a wide row, and replay walks the list in the API process.

A second process does not make those reads cheaper. It breaks the in-memory pieces listed under "One process".
