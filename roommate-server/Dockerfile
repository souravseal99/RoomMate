# --- Stage 1: Base ---
FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package*.json ./
COPY prisma ./prisma/

# --- Stage 2: Development (Hot reload + Compose Watch) ---
FROM base AS development
RUN npm install
RUN DATABASE_URL="postgresql://dummy:dummy@dummy:5432/dummy" npx prisma generate
COPY . .
EXPOSE 5000
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$SEED_ON_BOOT\" = \"true\" ]; then npm run db:seed:idempotent; fi && npm run dev:serve"]

# --- Stage 3: Production (Non-root, no dev watchers, no DB mutations on boot) ---
FROM base AS production
ENV NODE_ENV=production
RUN npm ci
RUN DATABASE_URL="postgresql://dummy:dummy@dummy:5432/dummy" npx prisma generate
COPY . .
RUN chown -R node:node /app
USER node
EXPOSE 5000
CMD ["sh", "-c", "npx prisma migrate status || echo 'WARNING: Pending or unverified database migrations detected. Run npm run db:migrate:deploy explicitly.'; exec npx vite-node src/server.ts"]
