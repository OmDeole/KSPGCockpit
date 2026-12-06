import { pool } from '../db';
import { createFiveSBackupSnapshot } from '../services/fivesBackup.service';

async function main() {
  const result = await createFiveSBackupSnapshot();
  console.log(
    `[db:backup] Created backup snapshot ${result.fileName} (${result.sizeBytes} bytes, sha256=${result.sha256})`
  );
  console.log('[db:backup] Table counts:', JSON.stringify(result.tableCounts));
  await pool.end();
}

main().catch(async (err) => {
  console.error('[db:backup] Backup failed:', err);
  await pool.end();
  process.exit(1);
});
