#!/usr/bin/env bash
# Replaces the database with a backup:
#   scripts/restore.sh backups/2027-03-03-030000-39f493e.dump
set -euo pipefail
backup="$(realpath "${1:?Name the backup to restore}")"
cd "$(dirname "$0")/.."

domain="$(sed -n 's/^DOMAIN=//p' .env)"

sql() {
  docker compose exec -T postgres psql -U app -d postgres --quiet --set ON_ERROR_STOP=1 "$@"
}

echo "This replaces all data of $domain with $(basename "$backup")."
read -r -p "Type the domain to continue: " answer

if [ "$answer" != "$domain" ]; then
  echo "Nothing was changed."
  exit 1
fi

docker compose stop api
trap 'docker compose start api' EXIT
scripts/backup.sh

# Fills a new database first. If that fails, the current one is untouched.
sql -c 'DROP DATABASE IF EXISTS app_restored' -c 'CREATE DATABASE app_restored'
docker compose exec -T postgres pg_restore -U app -d app_restored --exit-on-error < "$backup"

sql --single-transaction \
  -c 'ALTER DATABASE app RENAME TO app_replaced' \
  -c 'ALTER DATABASE app_restored RENAME TO app'
sql -c 'DROP DATABASE app_replaced WITH (FORCE)'

version="$(basename "$backup" .dump)"
echo "Restored. The backup belongs to version ${version##*-}. If another one is running, start that"
echo "version, or run scripts/deploy.sh to bring the restored data up to date."
