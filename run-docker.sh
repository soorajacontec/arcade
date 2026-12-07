#!/usr/bin/env bash
# Run on the server, from the project folder:
#   sudo bash run-docker.sh
# Builds and starts Arcade in Docker on port 8998. The VM's external IP is
# looked up automatically; to override it: sudo HOST=<address> bash run-docker.sh
set -euo pipefail
cd "$(dirname "$0")"

HOST=${HOST:-$(curl -fsS -m 5 -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip || true)}
PORT=${PORT:-8998}

die() { echo "Error: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "run this with sudo"
[ -f docker-compose.yml ] || die "run this from the project folder"
[ -n "$HOST" ] || die "could not look up the external IP. Use: sudo HOST=<address> bash run-docker.sh"
[ ! -f /opt/arcade/.env ] || die "the installer already set up Arcade here (/opt/arcade). Use 'sudo arcade' instead"

if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  echo "== Installing Docker"
  dnf -y install dnf-plugins-core
  dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
  dnf -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

free_gb=$(df -BG --output=avail /var | tail -1 | tr -dc 0-9)
[ "$free_gb" -ge 8 ] || die "need 8 GB free on /var (found $free_gb GB). Enlarge the disk first"

compose() { docker compose -p arcade "$@"; }
random_hex() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }
set_env() { sed -i "/^$1=/d" .env; printf '%s=%s\n' "$1" "$2" >>.env; }

if [ ! -f .env ]; then
  ! docker volume inspect arcade_pgdata >/dev/null 2>&1 ||
    die "an Arcade database already exists but .env is missing. Copy the old .env here first"
  (umask 077; : >.env)
  set_env POSTGRES_PASSWORD "$(random_hex)"
fi
secret=$(sed -n 's/^AUTH_SECRET=//p' .env)
if [ -z "$secret" ] || [ "$secret" = "replace-with-a-long-random-string" ]; then
  set_env AUTH_SECRET "$(random_hex)"
fi
set_env APP_PORT "$PORT"
set_env NEXTAUTH_URL "http://$HOST:$PORT"

# The Docker build needs this folder, and it is not in the repository
mkdir -p public

echo "== Building (the first time takes several minutes)"
compose build
compose up -d --wait postgres
compose run --rm -T migrate </dev/null

users=$(compose run --rm -T migrate node prisma/set-password.mjs count </dev/null | tail -1)
if [ "$users" = "0" ]; then
  echo "== Create the admin account (username: admin)"
  while true; do
    read -rsp "Admin password (8+ characters): " NEW_PASSWORD; echo
    export NEW_PASSWORD
    compose run --rm -T -e NEW_PASSWORD migrate node prisma/set-password.mjs create </dev/null && break
  done
  unset NEW_PASSWORD
fi

compose up -d app

if systemctl is-active --quiet firewalld; then
  firewall-cmd --quiet --permanent --add-port="$PORT/tcp"
  firewall-cmd --quiet --reload
fi

for _ in $(seq 60); do
  if curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/auth/session"; then
    echo "Arcade is running: http://$HOST:$PORT"
    echo "Also allow tcp:$PORT in the Google Cloud firewall."
    exit 0
  fi
  sleep 2
done
die "no answer on port $PORT. See: sudo docker compose -p arcade logs app"
