import { existsSync } from 'node:fs';

// Hosts that start the bot with a bare `node src/index.ts` don't pass --env-file.
// Precedence: real environment, then .env.local (written by `neon env pull`), then .env.
for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

export const env = {
  discordToken: required('DISCORD_TOKEN'),
  databaseUrl: required('DATABASE_URL'),
  /** Direct (non-pooled) connection for migrations. Falls back to DATABASE_URL. */
  migrationUrl: process.env.DATABASE_URL_UNPOOLED || undefined,
  devGuildId: process.env.DEV_GUILD_ID || undefined,
  logLevel: process.env.LOG_LEVEL ?? 'info',
  isProduction: process.env.NODE_ENV === 'production',
} as const;
