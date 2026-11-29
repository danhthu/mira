import * as fs from 'fs';
import * as path from 'path';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { attachSchema, poolConfig } from '../poolConfig';

dotenv.config({ path: path.resolve(__dirname, '../../../..', '.env') });

async function runSeed(): Promise<void> {
  const pool = new Pool(poolConfig());
  attachSchema(pool);

  const seedPath = path.join(__dirname, 'seed.sql');
  const sql = fs.readFileSync(seedPath, 'utf8');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('[seed] done — 6 persons, 20 time entries, 5 moments');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
