#!/usr/bin/env bash
# Arcade installer for AlmaLinux 9. Run as root:  sudo bash arcade-installer.run
# Running a newer installer again upgrades in place and keeps all data.
set -euo pipefail

HOME_DIR=/opt/arcade
SRC=$HOME_DIR/src
ENV_FILE=$HOME_DIR/.env
PORT=""
URL=""

say()  { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[33mWarning: %s\033[0m\n' "$*"; }
die()  { printf '\033[31mError: %s\033[0m\n' "$*" >&2; exit 1; }

usage() {
  cat <<USAGE
Usage: sudo bash $0 [--port 8338] [--url http://arcade.example.com:8338]

  --port  Port the app is served on (default 8338).
  --url   Address people type to reach the app (default: this server's IP and port).

The admin password is asked for on first install. For an unattended install,
set ARCADE_ADMIN_PASSWORD instead.
USAGE
}

while [ $# -gt 0 ]; do
  case "$1" in
    --port) PORT=${2:-}; shift 2 ;;
    --url)  URL=${2:-};  shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) usage; die "Unknown option: $1" ;;
  esac
done
[ -z "$PORT" ] || [[ "$PORT" =~ ^[0-9]+$ ]] || die "--port must be a number."

# ---------------------------------------------------------------- checks
[ "$(id -u)" -eq 0 ] || die "Run this with sudo."
. /etc/os-release
case "$ID:${VERSION_ID%%.*}" in
  almalinux:9) ;;
  almalinux:*|rocky:9|rhel:9) warn "Tested on AlmaLinux 9; this is $PRETTY_NAME." ;;
  *) die "This installer is for AlmaLinux 9. This is $PRETTY_NAME." ;;
esac
memory_mb=$(awk '/^(MemTotal|SwapTotal):/ {s+=$2} END {print int(s/1024)}' /proc/meminfo)
[ "$memory_mb" -ge 3000 ] || warn "Only ${memory_mb} MB of memory and swap. Building needs about 3 GB."
free_gb=$(df -BG --output=avail /var | tail -1 | tr -dc 0-9)
[ "$free_gb" -ge 8 ] || die "Need at least 8 GB free on /var (found ${free_gb} GB)."

# ---------------------------------------------------------------- Docker
if command -v docker >/dev/null && docker --version | grep -qi podman; then
  die "podman-docker is installed. Remove it first (dnf remove podman-docker), then run this again."
fi
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  say "Installing Docker"
  dnf -y install dnf-plugins-core
  dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
  dnf -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin \
    || die "Docker could not be installed. If dnf reports a conflict with podman or runc, remove that package and run this again."
fi
systemctl enable --now docker

if [ ! -d "$SRC" ]; then
  [ -z "$(docker ps -aq --filter label=com.docker.compose.project=arcade)" ] \
    || die "An 'arcade' Docker setup already exists here that this installer did not create."
  if [ ! -f "$ENV_FILE" ] && docker volume inspect arcade_pgdata >/dev/null 2>&1; then
    die "Old Arcade data exists (volume arcade_pgdata) but $ENV_FILE is missing. Restore that file first."
  fi
fi

# ---------------------------------------------------------------- upgrade safety copy
if [ -x /usr/bin/arcade ] && [ -f "$ENV_FILE" ] && [ -d "$SRC" ]; then
  say "Existing installation found: backing up the database first"
  arcade start-db
  arcade backup "$HOME_DIR/backups/before-upgrade-$(date +%Y%m%d-%H%M%S).dump"
fi

# ---------------------------------------------------------------- files
say "Copying the application to $SRC"
mkdir -p "$HOME_DIR/backups"
chmod 700 "$HOME_DIR/backups"
rm -rf "$SRC.new"
mkdir -p "$SRC.new"
start=$(awk '/^__ARCADE_PAYLOAD__$/ { print NR + 1; exit }' "$0")
[ -n "$start" ] || die "This file has no application in it. Use the .run file, not install.sh."
tail -n +"$start" "$0" | tar -xz -C "$SRC.new"
rm -rf "$SRC"
mv "$SRC.new" "$SRC"

# ---------------------------------------------------------------- settings
random_hex() { od -An -N"$1" -tx1 /dev/urandom | tr -d ' \n'; }
set_env() { sed -i "/^$1=/d" "$ENV_FILE"; printf '%s=%s\n' "$1" "$2" >>"$ENV_FILE"; }
get_env() { sed -n "s/^$1=//p" "$ENV_FILE"; }

if [ ! -f "$ENV_FILE" ]; then
  say "Creating settings with new random secrets"
  (umask 077; : >"$ENV_FILE")
  set_env POSTGRES_DB arcade
  set_env POSTGRES_USER arcade
  set_env POSTGRES_PASSWORD "$(random_hex 24)"
  set_env AUTH_SECRET "$(random_hex 32)"
fi
if [ -n "$PORT" ]; then set_env APP_PORT "$PORT"; elif [ -z "$(get_env APP_PORT)" ]; then set_env APP_PORT 8338; fi
PORT=$(get_env APP_PORT)
address=$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1)
if [ -n "$URL" ]; then set_env NEXTAUTH_URL "$URL"; elif [ -z "$(get_env NEXTAUTH_URL)" ]; then set_env NEXTAUTH_URL "http://${address:-localhost}:$PORT"; fi
URL=$(get_env NEXTAUTH_URL)

# ---------------------------------------------------------------- management command
cat >/usr/bin/arcade <<'CLI'
#!/usr/bin/env bash
# Manage the Arcade installation. Run with sudo.
set -euo pipefail
HOME_DIR=/opt/arcade
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo: sudo arcade $*" >&2; exit 1; }
compose() {
  docker compose -p arcade --project-directory "$HOME_DIR/src" --env-file "$HOME_DIR/.env" \
    -f "$HOME_DIR/src/docker-compose.yml" "$@"
}
case "${1:-}" in
  status)   compose ps ;;
  start)    compose up -d ;;
  start-db) compose up -d --wait postgres ;;
  stop)     compose stop ;;
  restart)  compose restart app ;;
  logs)     compose logs --tail=100 -f app ;;
  backup)
    file=${2:-$HOME_DIR/backups/arcade-$(date +%Y%m%d-%H%M%S).dump}
    (umask 077
     compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges' >"$file.part")
    mv "$file.part" "$file"
    echo "Backup saved: $file" ;;
  reset-password)
    user=${2:-admin}
    read -rsp "New password for $user: " NEW_PASSWORD; echo
    read -rsp "Again: " again; echo
    [ "$NEW_PASSWORD" = "$again" ] || { echo "The passwords don't match." >&2; exit 1; }
    export NEW_PASSWORD
    compose run --rm -e NEW_PASSWORD migrate node prisma/set-password.mjs reset "$user" ;;
  compose) shift; compose "$@" ;;
  *) echo "Use: sudo arcade status|start|stop|restart|logs|backup [file]|reset-password [user]" ;;
esac
CLI
chmod 755 /usr/bin/arcade

# ---------------------------------------------------------------- build and start
say "Building Arcade (the first time takes several minutes)"
arcade compose build
say "Preparing the database"
arcade start-db
arcade compose run --rm migrate

users=$(arcade compose run --rm -T migrate node prisma/set-password.mjs count </dev/null | tail -1)
if [ "$users" = "0" ]; then
  say "Create the admin account (username: admin)"
  if [ -n "${ARCADE_ADMIN_PASSWORD:-}" ]; then
    NEW_PASSWORD=$ARCADE_ADMIN_PASSWORD arcade compose run --rm -T -e NEW_PASSWORD migrate \
      node prisma/set-password.mjs create </dev/null
  else
    [ -r /dev/tty ] || die "No terminal to ask for a password. Set ARCADE_ADMIN_PASSWORD and run again."
    while true; do
      read -rsp "Choose the admin password (8+ characters): " first </dev/tty; echo
      read -rsp "Type it again: " second </dev/tty; echo
      if [ "$first" != "$second" ]; then echo "They don't match. Try again."; continue; fi
      if NEW_PASSWORD=$first arcade compose run --rm -T -e NEW_PASSWORD migrate \
        node prisma/set-password.mjs create </dev/null; then break; fi
    done
  fi
fi

say "Starting Arcade"
arcade start

if systemctl is-active --quiet firewalld; then
  firewall-cmd --quiet --permanent --add-port="$PORT/tcp" && firewall-cmd --quiet --reload
fi

for _ in $(seq 1 60); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/login" && ready=1 && break
  sleep 2
done
[ "${ready:-}" = 1 ] || die "Arcade did not answer on port $PORT. See: sudo arcade logs"

say "Arcade is installed"
cat <<DONE
Open:          $URL
Sign in as:    admin
Manage:        sudo arcade status | logs | restart | backup | reset-password
Settings:      $ENV_FILE   (keep a private copy; it holds the secrets)

Next: sign in, open Settings > Maintenance, and turn on scheduled backup.
DONE
exit 0
