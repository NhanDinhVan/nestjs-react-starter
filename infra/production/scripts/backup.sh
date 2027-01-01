#!/usr/bin/env bash
# Saves the database to backups/ and deletes old backups. The name of a file contains the time in
# UTC and the version of the API that was running.
set -euo pipefail
cd "$(dirname "$0")/.."

KEEP_DAYS=14

image="$(docker compose ps --all --format '{{.Image}}' api)"
version="${image#*:}"
file="backups/$(date -u +%Y-%m-%d-%H%M%S)-${version:-empty}.dump"

# Backups contain personal data, so only the current user may read them.
umask 077
mkdir -p backups
trap 'rm -f "$file.part"' EXIT

docker compose exec -T postgres pg_dump -U app -d app --format=custom > "$file.part"

# Reads the whole file back, so a damaged backup is noticed today and not when it is needed.
docker compose exec -T postgres pg_restore --file=/dev/null < "$file.part"

mv "$file.part" "$file"
find backups -name '*.dump' -mtime "+$KEEP_DAYS" -delete
echo "Saved $file"
