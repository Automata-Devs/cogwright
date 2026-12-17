import {
  DiscordAPIError,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  RESTJSONErrorCodes,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { actionSummary, auditReason, createCase } from '#services/moderation.ts';

const SNOWFLAKE = /^\d{17,20}$/;

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Lift a ban.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setContexts(InteractionContextType.Guild)
    .addStringOption((o) =>
      o.setName('user_id').setDescription('ID of the banned user').setRequired(true),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(500)),

  async execute(interaction) {
    const userId = interaction.options.getString('user_id', true).trim();
    const reason = interaction.options.getString('reason');
    if (!SNOWFLAKE.test(userId)) throw new UserError("That doesn't look like a user ID.");

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = await interaction.guild.bans
      .remove(userId, auditReason(interaction.user, reason))
      .catch((err) => {
        if (err instanceof DiscordAPIError && err.code === RESTJSONErrorCodes.UnknownBan) {
          throw new UserError('That user is not banned.');
        }
        throw err;
      });
    const target = user ?? (await interaction.client.users.fetch(userId));

    const record = await createCase(interaction.guild, {
      type: 'unban',
      target,
      moderator: interaction.user,
      reason,
    });
    await interaction.editReply({ embeds: [actionSummary('Unbanned', target, record)] });
  },
});
