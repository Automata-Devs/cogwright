import { existsSync } from 'node:fs';

// Hosts that start the bot with a bare `node src/index.ts` don't pass --env-file.
// Variables already set in the environment take precedence over the file.
if (existsSync('.env')) process.loadEnvFile();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

export const env = {
  discordToken: required('DISCORD_TOKEN'),
  databaseUrl: required('DATABASE_URL'),
  devGuildId: process.env.DEV_GUILD_ID || undefined,
  logLevel: process.env.LOG_LEVEL ?? 'info',
  isProduction: process.env.NODE_ENV === 'production',
} as const;
