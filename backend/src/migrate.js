import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { closeDatabase, ensureDatabaseConnection, query } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, '../schema.sql');

async function migrate() {
  const schema = await fs.readFile(schemaPath, 'utf-8');

  await ensureDatabaseConnection();
  await query(schema);
  await query(`
    ALTER TABLE holdings
    ADD COLUMN IF NOT EXISTS purchase_mep_rate NUMERIC(20, 8);
  `);

  await query(`
    ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS symbol TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS byma_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS broker_commission NUMERIC(20, 8) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS sale_mep_rate NUMERIC(20, 8),
    ADD COLUMN IF NOT EXISTS realized_gain_loss NUMERIC(20, 8),
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'ARS';
  `);

  await query(`
    ALTER TABLE transactions
    ALTER COLUMN holding_id DROP NOT NULL;
  `).catch(() => {});

  await query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'transactions_holding_id_fkey'
      ) THEN
        ALTER TABLE transactions DROP CONSTRAINT transactions_holding_id_fkey;
      END IF;
    END $$;
  `);

  await query(`
    ALTER TABLE transactions
    ADD CONSTRAINT transactions_holding_id_fkey
    FOREIGN KEY (holding_id) REFERENCES holdings(id) ON DELETE SET NULL;
  `).catch(() => {});

  await query(`
    UPDATE transactions t
    SET symbol = h.symbol,
        name = h.name
    FROM holdings h
    WHERE t.holding_id = h.id
      AND (t.symbol IS NULL OR t.symbol = '');
  `);

  console.log('PostgreSQL schema applied successfully.');
}

migrate()
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
