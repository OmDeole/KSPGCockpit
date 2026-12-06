import { sql } from 'drizzle-orm';
import { db, type DbClient } from '../db';
import { numberSequences } from '../db/schema';

export type DbOrTx = Pick<DbClient, 'execute' | 'select' | 'insert' | 'update'>;

export async function nextSequenceNumber(
  prefix: string,
  year: number = new Date().getFullYear(),
  padding = 3,
  executor: DbOrTx = db
): Promise<string> {
  const cleanPrefix = prefix.toUpperCase();
  const seqKey = `${cleanPrefix}-${year}`;

  const result = await executor.execute(sql`
    INSERT INTO fives.number_sequences (seq_key, prefix, year, last_value, padding, updated_at)
    VALUES (${seqKey}, ${cleanPrefix}, ${year}, 1, ${padding}, NOW())
    ON CONFLICT (seq_key)
    DO UPDATE SET
      last_value = fives.number_sequences.last_value + 1,
      updated_at = NOW()
    RETURNING last_value, padding
  `);

  const row = result.rows[0] as { last_value: number; padding: number } | undefined;
  const val = Number(row?.last_value ?? 1);
  const pad = Number(row?.padding ?? padding);
  return `${cleanPrefix}-${year}-${String(val).padStart(pad, '0')}`;
}

export async function ensureSequenceAtLeast(
  prefix: string,
  year: number,
  minValue: number,
  padding = 3,
  executor: DbOrTx = db
): Promise<void> {
  const cleanPrefix = prefix.toUpperCase();
  const seqKey = `${cleanPrefix}-${year}`;

  await executor.execute(sql`
    INSERT INTO fives.number_sequences (seq_key, prefix, year, last_value, padding, updated_at)
    VALUES (${seqKey}, ${cleanPrefix}, ${year}, ${minValue}, ${padding}, NOW())
    ON CONFLICT (seq_key)
    DO UPDATE SET
      last_value = GREATEST(fives.number_sequences.last_value, ${minValue}),
      updated_at = NOW()
  `);
}

export async function listSequences() {
  return db.select().from(numberSequences);
}
