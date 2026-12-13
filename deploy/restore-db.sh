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

if [[ ! -f .env ]]; then
  echo "missing .env in $ROOT" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

: "${POSTGRES_USER:?POSTGRES_USER missing in .env}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD missing in .env}"
: "${POSTGRES_DB:?POSTGRES_DB missing in .env}"

# The database names below go into SQL unquoted.
if [[ ! "$POSTGRES_DB" =~ ^[a-z_][a-z0-9_]*$ ]]; then
  echo "POSTGRES_DB must be a lowercase identifier: $POSTGRES_DB" >&2
  exit 1
fi

COMPOSE_CMD=${COMPOSE_CMD:-docker compose}
STAMP="$(date -u +%Y%m%d_%H%M%S)"
RESTORE_DB="${POSTGRES_DB}_restore"
PREVIOUS_DB="${POSTGRES_DB}_before_${STAMP}"

in_postgres() {
  $COMPOSE_CMD exec -T \
    -e PGPASSWORD="$POSTGRES_PASSWORD" \
    -e "PGOPTIONS=-c client_min_messages=warning" \
    postgres "$@"
}

drop_restore_db() {
  in_postgres dropdb -U "$POSTGRES_USER" --if-exists "$RESTORE_DB"
}

# Both renames commit together or not at all. A rename fails while another session uses that database.
swap_databases() {
  printf 'BEGIN;\nALTER DATABASE %s RENAME TO %s;\nALTER DATABASE %s RENAME TO %s;\nCOMMIT;\n' \
    "$POSTGRES_DB" "$PREVIOUS_DB" "$RESTORE_DB" "$POSTGRES_DB" |
    in_postgres psql -X -q -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1
}

print_way_back() {
  local discarded_db="${POSTGRES_DB}_discarded_${STAMP}"
  echo "the previous data is in database $PREVIOUS_DB; nothing drops it on its own"
  echo "to go back: $COMPOSE_CMD stop backend && $COMPOSE_CMD exec -T postgres psql -U $POSTGRES_USER -d postgres -1 -c 'ALTER DATABASE $POSTGRES_DB RENAME TO $discarded_db' -c 'ALTER DATABASE $PREVIOUS_DB RENAME TO $POSTGRES_DB' && $COMPOSE_CMD start backend"
  echo "to drop it: $COMPOSE_CMD exec -T postgres dropdb -U $POSTGRES_USER $PREVIOUS_DB"
}

# A run killed past its EXIT trap leaves its database behind.
drop_restore_db
in_postgres createdb -U "$POSTGRES_USER" "$RESTORE_DB"
trap drop_restore_db EXIT

echo "loading $DUMP_PATH into $RESTORE_DB; the backend keeps serving"
in_postgres pg_restore -U "$POSTGRES_USER" -d "$RESTORE_DB" --no-owner \
  --single-transaction --exit-on-error <"$DUMP_PATH"

echo "stopping backend"
$COMPOSE_CMD stop backend
if ! swap_databases; then
  echo "the rename failed, so $POSTGRES_DB is unchanged; starting backend" >&2
  $COMPOSE_CMD start backend
  exit 1
fi
print_way_back

echo "starting backend"
$COMPOSE_CMD start backend
echo "restore complete"
