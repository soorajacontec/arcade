#!/usr/bin/env bash
# Packs the application and install.sh into one file: dist/arcade-installer-<date>.run
set -euo pipefail
cd "$(dirname "$0")/.."

out="dist/arcade-installer-$(date +%Y%m%d).run"
mkdir -p dist public   # public is not in the repository

# Only what is listed here is shipped, so local settings, data and secrets stay behind.
payload=(
  app components lib prisma public
  instrumentation.ts proxy.ts next.config.ts postcss.config.mjs prisma.config.ts
  tsconfig.json eslint.config.mjs components.json package.json package-lock.json
  Dockerfile docker-compose.yml .dockerignore .env.example README.md
)

{
  cat installer/install.sh
  echo "__ARCADE_PAYLOAD__"
  tar -cz --owner=0 --group=0 \
    --exclude=lib/generated \
    --exclude='public/sw.js*' --exclude='public/workbox-*' --exclude='public/swe-worker*' \
    "${payload[@]}"
} >"$out"
chmod 755 "$out"
(cd dist && sha256sum "$(basename "$out")" >"$(basename "$out").sha256")
echo "$out ($(du -h "$out" | cut -f1))"
