import {
  DiscordAPIError,
  type Interaction,
  MessageFlags,
  RESTJSONErrorCodes,
  type RepliableInteraction,
} from 'discord.js';
import { commands, components } from '#commands/index.ts';
import { UserError } from '#lib/command.ts';
import { failure } from '#lib/embeds.ts';
import { logger } from '#lib/logger.ts';

export async function onInteractionCreate(interaction: Interaction) {
  if (!interaction.inCachedGuild()) {
    // Commands are guild-only, so this means the bot was added without its bot user.
    if (interaction.isRepliable()) {
      await interaction.reply({
        embeds: [failure('Add me to this server to use my commands.')],
        flags: MessageFlags.Ephemeral,
      });
    }
    return;
  }

  if (interaction.isChatInputCommand()) {
    const command = commands.get(interaction.commandName);
    if (command) await run(interaction, () => command.execute(interaction));
  } else if (interaction.isButton()) {
    const [prefix = '', ...args] = interaction.customId.split(':');
    const component = components.get(prefix);
    if (component) await run(interaction, () => component.execute(interaction, args));
  }
}

async function run(interaction: RepliableInteraction<'cached'>, handler: () => Promise<unknown>) {
  try {
    await handler();
  } catch (err) {
    const embeds = [failure(describeError(err, interaction))];
    const respond = interaction.replied
      ? interaction.followUp({ embeds, flags: MessageFlags.Ephemeral })
      : interaction.deferred
        ? interaction.editReply({ embeds })
        : interaction.reply({ embeds, flags: MessageFlags.Ephemeral });
    await respond.catch(() => {});
  }
}

function describeError(err: unknown, interaction: RepliableInteraction<'cached'>) {
  if (err instanceof UserError) return err.message;
  if (err instanceof DiscordAPIError && err.code === RESTJSONErrorCodes.MissingPermissions) {
    return "I'm missing permissions to do that. Check my role and the channel's permissions.";
  }

  logger.error(
    {
      err,
      guildId: interaction.guildId,
      interaction: interaction.isCommand() ? interaction.commandName : interaction.customId,
    },
    'Interaction failed',
  );
  return 'Something went wrong. Please try again later.';
}
