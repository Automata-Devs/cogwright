import { Events } from 'discord.js';
import { createClient } from '#client.ts';
import { runMigrations, sql } from '#db/index.ts';
import { env } from '#env.ts';
import { registerEvents } from '#events/index.ts';
import { logger } from '#lib/logger.ts';
import { startReminderLoop } from '#services/reminders.ts';

process.on('unhandledRejection', (err) => logger.error({ err }, 'Unhandled rejection'));

await runMigrations();

const client = createClient();
registerEvents(client);

let stopReminders = () => {};
client.once(Events.ClientReady, (ready) => {
  stopReminders = startReminderLoop(ready);
});

await client.login(env.discordToken);

async function shutdown(signal: NodeJS.Signals) {
  logger.info({ signal }, 'Shutting down');
  stopReminders();
  await client.destroy();
  await sql.end({ timeout: 5 });
  process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
