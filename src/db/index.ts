import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { env } from '#env.ts';
import * as schema from './schema.ts';

export const sql = postgres(env.databaseUrl, { max: 10, onnotice: () => {} });
export const db = drizzle(sql, { schema, casing: 'snake_case' });

/** Runs migrations over a direct connection when one is configured: poolers can break them. */
export async function runMigrations() {
  const migrationsFolder = join(import.meta.dirname, '../../drizzle');
  if (!env.migrationUrl) return migrate(db, { migrationsFolder });

  const direct = postgres(env.migrationUrl, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(direct, { casing: 'snake_case' }), { migrationsFolder });
  } finally {
    await direct.end();
  }
}
