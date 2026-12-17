import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { success } from '#lib/embeds.ts';

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete recent messages in this channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setContexts(InteractionContextType.Guild)
    .addIntegerOption((o) =>
      o
        .setName('amount')
        .setDescription('How many messages to delete')
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true),
    )
    .addUserOption((o) => o.setName('user').setDescription('Only delete messages from this user')),

  async execute(interaction) {
    const { channel } = interaction;
    if (!channel) throw new UserError("I can't access this channel.");

    const amount = interaction.options.getInteger('amount', true);
    const user = interaction.options.getUser('user');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // With a user filter, scan a full page so we can still find `amount` matches.
    const fetched = await channel.messages.fetch({ limit: user ? 100 : amount });
    const targets = fetched
      .filter((m) => !m.pinned && (!user || m.author.id === user.id))
      .first(amount);

    // `true` skips messages older than 14 days, which Discord can't bulk delete.
    const deleted = targets.length ? await channel.bulkDelete(targets, true) : null;
    const count = deleted?.size ?? 0;

    await interaction.editReply({
      embeds: [
        success(
          count
            ? `Deleted ${count} message${count === 1 ? '' : 's'}.`
            : 'Nothing to delete. Messages older than 14 days cannot be bulk deleted.',
        ),
      ],
    });
  },
});
