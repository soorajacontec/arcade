#!/usr/bin/env bash
# Run on the Google Cloud VM, from the folder with docker-compose.yml and .env:
#   bash change-port.sh
# Moves the app to port 8998.
set -euo pipefail

NEW=8998
HOST=$(curl -fsS -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip)

[ -f docker-compose.yml ] && [ -f .env ] || { echo "ERROR: run this in the folder with docker-compose.yml and .env" >&2; exit 1; }

DOCKER="docker"
docker info >/dev/null 2>&1 || DOCKER="sudo docker"

backup=".env.bak.$(date +%s)"
cp -p .env "$backup"

set_env() {
  if grep -q "^$1=" .env; then
    sed -i "s|^$1=.*|$1=$2|" .env
  else
    printf '\n%s=%s\n' "$1" "$2" >> .env
  fi
}
set_env APP_PORT "$NEW"
set_env NEXTAUTH_URL "http://$HOST:$NEW"

mkdir -p public
$DOCKER compose up -d --build app
$DOCKER compose port app 8998
echo "Done (old settings saved in $backup)."
echo "Now allow tcp:$NEW in the Google Cloud firewall, then open http://$HOST:$NEW"
