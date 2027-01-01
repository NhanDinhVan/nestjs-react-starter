#!/usr/bin/env bash
# Starts the version of the current commit, or goes back to one that was built before:
#   scripts/deploy.sh
#   scripts/deploy.sh 39f493e
set -euo pipefail
cd "$(dirname "$0")/.."

export IMAGE_TAG="${1:-$(git rev-parse --short HEAD)}"

if [ $# -eq 0 ]; then
  docker compose build
fi

docker compose up -d --wait postgres
scripts/backup.sh

# The old version keeps answering meanwhile. If a migration fails, it simply stays.
docker compose run --rm migrate

# One after the other, so Caddy can hold requests while the API restarts.
docker compose up -d --wait --no-build api
docker compose up -d --wait --no-build
echo "Version $IMAGE_TAG is running."
