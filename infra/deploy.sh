#!/usr/bin/env bash
# Starts the version of the current commit, or goes back to one that was built before:
#   infra/deploy.sh
#   infra/deploy.sh 39f493e
set -euo pipefail
cd "$(dirname "$0")"

export IMAGE_TAG="${1:-$(git rev-parse --short HEAD)}"

compose() {
  docker compose --env-file .env.deploy -f docker-compose.deploy.yml "$@"
}

if [ $# -eq 0 ]; then
  compose build
fi

# The old version keeps answering meanwhile. If a migration fails, it simply stays.
compose run --rm migrate

# One after the other, so Caddy can hold requests while the API restarts.
compose up -d --wait --no-build api
compose up -d --wait --no-build
echo "Version $IMAGE_TAG is running."
