# syntax=docker/dockerfile:1

##
## Base: AlmaLinux 9 with the Node.js 24 application stream module enabled.
##
FROM almalinux:9 AS base
RUN dnf -y module enable nodejs:24 \
    && dnf -y install nodejs npm shadow-utils \
    && dnf clean all
WORKDIR /app

##
## deps: install full dependencies (used for both building and running migrations).
##
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

##
## builder: compile the Next.js app (standalone output) and generate the Prisma client.
##
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build

##
## migrator: minimal image carrying the Prisma CLI + schema, used as a one-shot
## docker-compose service to run `prisma migrate deploy` before the app starts.
##
FROM base AS migrator
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npx prisma generate
CMD ["npx", "prisma", "migrate", "deploy"]

##
## runner: slim runtime image with only the standalone server output.
##
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=8998

RUN useradd --system --create-home --uid 1001 nextjs

# OCR for scanned archive documents (runs locally; nothing is sent elsewhere).
RUN dnf -y install epel-release \
    && dnf -y install tesseract tesseract-langpack-eng tesseract-langpack-ara poppler-utils \
    && dnf -y module enable postgresql:16 \
    && dnf -y install postgresql \
    && dnf clean all

# Safety copies made before a restore. Owned by the app user so the volume is writable.
RUN mkdir -p /app/backups && chown nextjs:nextjs /app/backups

COPY --from=builder /app/public ./public
# Restoring an older backup re-applies the migrations it is missing.
COPY --from=builder /app/prisma/migrations ./prisma/migrations
COPY --from=builder --chown=nextjs:nextjs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8998

CMD ["node", "server.js"]
