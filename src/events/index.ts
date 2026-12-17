import { type Client, Events } from 'discord.js';
import { logger } from '#lib/logger.ts';
import { handleMessageXp } from '#services/leveling.ts';
import { deleteGuildData } from '#services/settings.ts';
import { welcomeMember } from '#services/welcome.ts';
import { onInteractionCreate } from './interaction-create.ts';

/** Wraps an async listener so a failure is logged instead of becoming an unhandled rejection. */
const safe =
  <Args extends unknown[]>(event: string, listener: (...args: Args) => Promise<unknown>) =>
  (...args: Args) =>
    void listener(...args).catch((err) => logger.error({ err, event }, 'Event listener failed'));

export function registerEvents(client: Client) {
  client.once(
    Events.ClientReady,
    safe(Events.ClientReady, async (ready) => {
      // Cached for /help's clickable command mentions.
      await ready.application.commands.fetch();
      logger.info(
        { user: ready.user.tag, guilds: ready.guilds.cache.size, shards: ready.ws.shards.size },
        'Ready',
      );
    }),
  );

  client.on(Events.InteractionCreate, safe(Events.InteractionCreate, onInteractionCreate));

  client.on(
    Events.MessageCreate,
    safe(Events.MessageCreate, async (message) => {
      if (!message.inGuild() || message.author.bot || message.webhookId || message.system) return;
      await handleMessageXp(message);
    }),
  );

  client.on(Events.GuildMemberAdd, safe(Events.GuildMemberAdd, welcomeMember));

  client.on(
    Events.GuildDelete,
    safe(Events.GuildDelete, async (guild) => {
      await deleteGuildData(guild.id);
      logger.info({ guildId: guild.id }, 'Left guild, data deleted');
    }),
  );

  client.on(Events.Warn, (message) => logger.warn(message));
  client.on(Events.Error, (err) => logger.error({ err }, 'Client error'));
}
