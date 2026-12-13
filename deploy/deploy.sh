#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

wait_until_healthy() {
  local service="$1"
  local deadline=$((SECONDS + 120))
  local health_status="missing"
  local container_id=""
  local inspected=""

  while (( SECONDS < deadline )); do
    container_id="$(docker compose ps -q "$service")"
    container_id="${container_id%%$'\n'*}"
    health_status="missing"
    if [[ -n "$container_id" ]]; then
      if inspected="$(docker inspect --format '{{.State.Health.Status}}' "$container_id" 2>/dev/null)"; then
        health_status="$inspected"
      fi
    fi
    if [[ "$health_status" == "healthy" ]]; then
      return 0
    fi
    if [[ "$health_status" == "unhealthy" ]]; then
      break
    fi
    if (( SECONDS + 2 >= deadline )); then
      break
    fi
    sleep 2
  done

  echo "${service} health is ${health_status}" >&2
  docker compose logs --tail 80 "$service" || true
  exit 1
}

require_clean_checkout() {
  local local_changes
  local_changes="$(git status --porcelain)"
  if [[ -n "$local_changes" ]]; then
    echo "the checkout has local changes; stopping before the pull:" >&2
    echo "$local_changes" >&2
    exit 1
  fi
}

# git pull --ff-only exits 0 when the host has a commit of its own, so it proves nothing alone.
require_head_at_origin_main() {
  local head origin_main
  head="$(git rev-parse HEAD)"
  origin_main="$(git rev-parse origin/main)"
  if [[ "$head" != "$origin_main" ]]; then
    echo "checkout ${head:0:7} is not origin/main ${origin_main:0:7}; stopping before the build" >&2
    exit 1
  fi
}

backup_running_database() {
  # A first deploy has no database to back up yet.
  if [[ -z "$(docker compose ps -q postgres)" ]]; then
    echo "postgres is not running; skipping the backup"
    return 0
  fi
  ./deploy/backup-db.sh
}

echo "previous $(git rev-parse --short HEAD)"
# The host never holds its own commits, so anything but a fast-forward is a mistake to stop on.
require_clean_checkout
git pull --ff-only
require_head_at_origin_main
# Build while the old containers still serve, then back up right before
# the new backend starts and runs its migrations.
docker compose build
backup_running_database
docker compose up -d

for service in postgres backend frontend; do
  wait_until_healthy "$service"
done

docker compose ps
