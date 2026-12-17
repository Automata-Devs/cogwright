import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { env } from '#env.ts';
import * as schema from './schema.ts';

export const sql = postgres(env.databaseUrl, { max: 10, onnotice: () => {} });
export const db = drizzle(sql, { schema, casing: 'snake_case' });

export const runMigrations = () =>
  migrate(db, { migrationsFolder: join(import.meta.dirname, '../../drizzle') });
