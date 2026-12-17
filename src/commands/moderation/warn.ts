import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { actionSummary, assertCanModerate, createCase, notifyUser } from '#services/moderation.ts';

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Formally warn a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('member').setDescription('Member to warn').setRequired(true))
    .addStringOption((o) =>
      o.setName('reason').setDescription('Reason').setMaxLength(500).setRequired(true),
    ),

  async execute(interaction) {
    const member = interaction.options.getMember('member');
    const reason = interaction.options.getString('reason', true);
    if (!member) throw new UserError('That user is not in this server.');
    if (member.user.bot) throw new UserError("Bots can't be warned.");

    assertCanModerate(interaction, member);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const notified = await notifyUser(member.user, interaction.guild, 'warn', reason);
    const record = await createCase(interaction.guild, {
      type: 'warn',
      target: member.user,
      moderator: interaction.user,
      reason,
    });
    await interaction.editReply({
      embeds: [actionSummary('Warned', member.user, record, notified)],
    });
  },
});
