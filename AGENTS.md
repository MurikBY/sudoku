# AGENTS.md

Telegram Mini App: Sudoku with a technique-based puzzle generator, coach hints, lessons, and party play.

## Stack and layout

| Part | Stack | Path |
|---|---|---|
| Backend | FastAPI, SQLAlchemy 2 async, asyncpg, Alembic, aiogram 3, uv | `backend/` (`app/`, `alembic/`, `tests/`, `scripts/`) |
| Frontend | React 19, Vite, TypeScript, Tailwind 4 | `frontend/` |
| Database | PostgreSQL 16 | `docker-compose.yml` |
| Infra | Docker Compose | `docker-compose*.yml`, `deploy/` |

Backend layers: `api/` (routers, HTTP only) → `services/` (business logic) → `models/` (SQLAlchemy). Domain errors derive from the categories in `services/errors.py` and become HTTP responses only in `api/errors.py`; HTTP routers do not catch them. The party WebSocket route catches its ticket and membership errors and closes with code 4401. Game logic lives in `services/games/`. Player stats and the clean-best rating live in `services/stats/`, and party lobby, start, and responses live in `services/party/`. `schemas/` are request/response models, and `api/mappers.py` turns ORM and domain objects into them. The sudoku engine lives in `services/sudoku/`. The pool refill generates puzzles in a worker process (`services/puzzle_generator.py`, `services/sudoku/generation_worker.py`), never on the event loop or in a thread. Technique iterators live in `services/sudoku/technique_steps.py`: the coach explains the first step, and the rating solver applies the scan. Frontend navigation is the `ScreenState` reducer in `hooks/screenState.ts`, and `AppScreens.tsx` renders on `screen.name`. Back is Telegram's native arrow: every screen except Home registers exactly one handler with `hooks/useTelegramBack.ts`, in the component that knows the screen's state, and an open dialog registers its own on top. Board edits share the queue in `hooks/useBoardActionQueue.ts`.

## Rules for this repository

- Write short, single-purpose functions; extract reusable logic into helpers. Split files by responsibility: state apart from rendering, one feature per file. Lint enforces the length: ruff `max-statements` 25, and ESLint `max-lines-per-function` 80 without blank lines and comments. Tests and applied migrations are exempt.
- No silent fallbacks when reading data. Missing or invalid values raise.
- Interface text comes from the dictionaries in `frontend/src/content/uiText/`: `en.ts` defines the keys, and `be.ts` and `uk.ts` have each one. Components read it with `useUiText()`; `lib/` modules return a `UiTextKey` or take the language as an argument. A template is a whole sentence with named `{places}`, never glued from pieces.
- Config comes from environment variables and is validated at startup in `app/config.py`. Secrets live in `.env` only; `.env.example` is committed.
- Every schema change is an Alembic migration. Never edit an applied migration. `tests/test_schema_matches_models.py` fails when the migrated schema and the models disagree.
- Tests create their own database engine; never use the process-global engine in tests.
- Time is tz-aware UTC; a naive datetime is an error. Code that needs the current time takes it as an argument. Conversion to local time lives in one place.
- Checks: [`docs/COMMANDS.md`](docs/COMMANDS.md), each command exactly as written there, from the repository root. Backend tests run against the disposable test Postgres from that file, never the dev database. CI runs the same checks. It also applies the migrations to an empty database before the tests, reports test coverage, and builds the backend and frontend Docker images.
- Verify with linters, tests, and throwaway scripts; do not start the application.
- Telegram Mini App rules: HTTP auth is the `X-Init-Data` header, verified with HMAC and `compare_digest`, rejected when `auth_date` is older than 24 hours or more than 60 seconds in the future. WebSocket auth uses a one-time ticket, never `initData` in the URL. `index.html` and `version.json` are served with `no-store`; hashed assets are `immutable`; a `buildId` mismatch reloads once. Layout reads the `--safe-*` tokens, which prefer Telegram's `--tg-safe-area-inset-*` and fall back to `env(safe-area-inset-*)`; full-height screens use `--app-vh`, taken from `viewportStableHeight`.
- Deployment is scripted: commit, push, then run `deploy/deploy.sh` on the host. It pulls fast-forward only, builds the images, and backs up the database before the new backend runs its migrations. Backups, their schedule, and restore are in [`docs/DEPLOY.md`](docs/DEPLOY.md). The host never holds hand-edited code. Never remove volumes there (`docker compose down -v`).
- Deploy and backup scripts: the deploy stops unless the checkout equals `origin/main` and the tree is clean, since `git pull --ff-only` exits 0 when the host has its own commit. A dump is written under a temporary name, checked, then renamed. A restore goes into an empty database, never `pg_restore --clean` into the live one. A file is never written straight to its target: temporary file, check, `mv`.
- Docker images in `FROM` and `image:` name an exact version with a digest, never `latest` or a branch tag. nginx stays on the stable branch (even minor). Dependabot brings new versions as PRs; Python minor, Node major and PostgreSQL major are ignored in `.github/dependabot.yml` and move by hand. Odd nginx minors are ignored there one by one, so the next stable branch arrives as a PR; extend that list before it runs out. Dependabot does not see `services.*.image` in workflows, the test container in `docs/COMMANDS.md`, or the rule that allows it in `.claude/settings.json`: all three use the same Postgres ref as `docker-compose.yml`, updated by hand after a Dependabot PR.
- `docs/DECISIONS.md` is never rewritten: a changed decision is a new entry, and the old one is marked `superseded by` the new one. Each entry names the rejected options and why.
- Known defects left unfixed go into the `## Backlog` of `docs/PLAN.md`. The file is local: `.gitignore` keeps it out of git, so it is never committed. It also holds the planned work: read it before proposing what to do next. A defect is one line: where (file and function, no line numbers), what is wrong, where it came from; delete the line when its fix is committed. Security issues and data loss are not parked there: raise them at once. If the checkout has no `docs/PLAN.md` (a fresh clone, a worktree, a cloud session), do not create it: a file made there never reaches the owner. Put the same lines in the final report instead.
- Commits: one logical change per commit, Conventional Commits `type: subject`. Types in lowercase: `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `chore`, `ci`; `build` covers the Dockerfiles and lockfiles. The subject is imperative English stating the outcome, about one line, with no trailing period. A body only when the subject cannot say why. Example: `fix: reject initData older than one day`.

## Docs

| File | Answers |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Where the code lives and how a request moves |
| [`docs/ENGINE.md`](docs/ENGINE.md) | How puzzles are rated and generated |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Why the main choices were made |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Trust boundaries and known limits |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | How the host is deployed, backed up, and restored |
| [`docs/LEARN.md`](docs/LEARN.md) | How Learn works |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Palette, type, and the gazette components |
| [`docs/COMMANDS.md`](docs/COMMANDS.md) | How to run the checks and the test database |
