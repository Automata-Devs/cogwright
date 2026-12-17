import { type APIApplication, REST, Routes } from 'discord.js';
import { commands } from '#commands/index.ts';
import { sql } from '#db/index.ts';
import { env } from '#env.ts';
import { logger } from '#lib/logger.ts';

const rest = new REST().setToken(env.discordToken);
const { id: applicationId } = (await rest.get(Routes.currentApplication())) as APIApplication;

const body = [...commands.values()].map((command) => command.data.toJSON());
const route = env.devGuildId
  ? Routes.applicationGuildCommands(applicationId, env.devGuildId)
  : Routes.applicationCommands(applicationId);

await rest.put(route, { body });
logger.info(
  { count: body.length, scope: env.devGuildId ? `guild ${env.devGuildId}` : 'global' },
  'Deployed commands',
);
await sql.end();
