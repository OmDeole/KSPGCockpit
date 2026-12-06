import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { config } from '../lib/config';
import * as schema from './schema';

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 15,
  idleTimeoutMillis: 30000,
});

export const db = drizzle(pool, { schema });

export type DbClient = typeof db;

export async function checkDbHealth(): Promise<boolean> {
  await db.execute(sql`SELECT 1`);
  return true;
}

export async function closeDb(): Promise<void> {
  await pool.end();
}
