import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) {
  // During build time or CLI operations, DATABASE_URL might not be present.
  // We can default it or check to avoid throwing at initial config load.
}

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || '',
  },
});
