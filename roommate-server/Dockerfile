# --- Stage 1: Base ---
FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl && corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY roommate-app/package.json ./roommate-app/package.json
COPY roommate-server/package.json ./roommate-server/package.json
COPY roommate-server/prisma ./roommate-server/prisma/
COPY roommate-server/prisma.config.ts ./roommate-server/prisma.config.ts

# --- Stage 2: Development (Hot reload + Compose Watch) ---
FROM base AS development
RUN pnpm install --frozen-lockfile --filter roommate-server...
WORKDIR /app/roommate-server
RUN DATABASE_URL="postgresql://dummy:dummy@dummy:5432/dummy" pnpm exec prisma generate
COPY roommate-server ./
EXPOSE 5000
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && if [ \"$SEED_ON_BOOT\" = \"true\" ]; then pnpm run db:seed:idempotent; fi && pnpm run dev:serve"]

# --- Stage 3: Production (Non-root, no dev watchers, no DB mutations on boot) ---
FROM base AS production
ENV NODE_ENV=production
RUN pnpm install --frozen-lockfile --filter roommate-server...
WORKDIR /app/roommate-server
RUN DATABASE_URL="postgresql://dummy:dummy@dummy:5432/dummy" pnpm exec prisma generate
COPY roommate-server ./
RUN chown -R node:node /app
USER node
EXPOSE 5000
CMD ["sh", "-c", "pnpm exec prisma migrate status || echo 'WARNING: Pending or unverified database migrations detected. Run pnpm run db:migrate:deploy explicitly.'; exec pnpm exec vite-node src/server.ts"]
