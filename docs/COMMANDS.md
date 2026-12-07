# Commands

Every command runs from the repository root, exactly as written. `.claude/settings.json` allows them and sets the `env` they need: `DATABASE_URL` of the test database below and the non-secret values `backend/app/config.py` requires, the same as in CI.

Deploy, backups and restore: [DEPLOY.md](DEPLOY.md).

## Test database

Backend tests run against a disposable Postgres, never the dev database. Its data lives in RAM and disappears when the container stops, it listens on `127.0.0.1` only, and its password `test` is not a secret: CI uses the same.

```bash
docker run -d --rm --name sudoku-test-pg -e POSTGRES_USER=sudoku -e POSTGRES_PASSWORD=test -e POSTGRES_DB=sudoku_test --tmpfs /var/lib/postgresql/data -p 127.0.0.1:55433:5432 postgres:16.16-alpine@sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d
```

```bash
docker exec sudoku-test-pg pg_isready -h 127.0.0.1 -U sudoku -d sudoku_test
```

```bash
docker stop sudoku-test-pg
```

- Repeat `pg_isready` until it prints `accepting connections`. It checks TCP on purpose: on first start the image runs a temporary server on the Unix socket only, and a socket check reports ready too early.
- If `docker run` says the name is already in use, the container is running: reuse it.
- The image is the same ref as `docker-compose.yml`. Dependabot does not see it here: update it by hand together with CI and with `.claude/settings.json`, whose rule allows this command as an exact string.

## Backend checks

```bash
uv run --directory backend ruff check . ../deploy
```

```bash
uv run --directory backend ruff format --check . ../deploy
```

```bash
uv run --directory backend mypy app ../deploy
```

```bash
uv run --directory backend python scripts/export_openapi.py --check
```

```bash
uv run --directory backend pytest
```

Tests read `DATABASE_URL` from the environment, not from `.env`. It must name a `*_test` database, otherwise pytest exits with code 2.

## Frontend checks

```bash
npm --prefix frontend run gen:api
```

```bash
git diff --exit-code frontend/src/api/schema.d.ts
```

```bash
npm --prefix frontend run lint
```

```bash
npm --prefix frontend run typecheck
```

```bash
npm --prefix frontend test
```

```bash
npm --prefix frontend run build
```

CI runs the same checks. It also applies the migrations to an empty database before the tests, reports test coverage, and builds the backend and frontend Docker images.
