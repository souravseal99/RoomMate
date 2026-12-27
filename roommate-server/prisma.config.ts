import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'vite-node prisma/seed.ts --idempotent',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
