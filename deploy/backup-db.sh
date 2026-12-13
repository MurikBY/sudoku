#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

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

COMPOSE_CMD=${COMPOSE_CMD:-docker compose}
BACKUP_DIR=${BACKUP_DIR:-"$ROOT/backups"}
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DUMP_PATH="$BACKUP_DIR/sudoku-${STAMP}.dump"
# Not a *.dump name: neither prune_backups.py nor whoever picks a dump to restore takes it for one.
PARTIAL_PATH="$DUMP_PATH.partial"

remove_partial_dump() {
  rm -f "$PARTIAL_PATH"
}

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
# A run killed past its EXIT trap (SIGKILL, a reboot) leaves its .partial behind.
rm -f "$BACKUP_DIR"/sudoku-*.dump.partial
trap remove_partial_dump EXIT

echo "dumping to $PARTIAL_PATH"
$COMPOSE_CMD exec -T \
  -e PGPASSWORD="$POSTGRES_PASSWORD" \
  postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc \
  >"$PARTIAL_PATH"

chmod 600 "$PARTIAL_PATH"

# pg_restore reads every data block to write the SQL script, so a truncated dump fails here.
echo "checking that $PARTIAL_PATH reads in full"
$COMPOSE_CMD exec -T postgres pg_restore --file=/dev/null <"$PARTIAL_PATH"

mv "$PARTIAL_PATH" "$DUMP_PATH"
echo "wrote $DUMP_PATH"

# Runs only after the new dump is checked and in place, so a failed dump never costs an old one.
python3 "$ROOT/deploy/prune_backups.py" "$BACKUP_DIR"
