import path from 'path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';

export async function runMigrations(): Promise<void> {
  const migrationsFolder = path.resolve(process.cwd(), 'drizzle');
  await migrate(db, {
    migrationsFolder,
    migrationsSchema: 'fives_migrations',
  });
}

// Allow running directly via `tsx db/migrate.ts`
const isEntrypoint =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith(path.join('db', 'migrate.ts'));

if (isEntrypoint) {
  runMigrations()
    .then(async () => {
      console.log('[db:migrate] Migrations applied successfully to schema "fives".');
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[db:migrate] Migration failed:', err);
      await pool.end();
      process.exit(1);
    });
}
