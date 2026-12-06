import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['fives'],
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:swaraj2006@localhost:5432/kaizen_db',
  },
  verbose: true,
  strict: true,
});
