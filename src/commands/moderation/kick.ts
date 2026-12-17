import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import {
  actionSummary,
  assertCanModerate,
  auditReason,
  createCase,
  notifyUser,
} from '#services/moderation.ts';

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from the server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('member').setDescription('Member to kick').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(500)),

  async execute(interaction) {
    const member = interaction.options.getMember('member');
    const reason = interaction.options.getString('reason');
    if (!member) throw new UserError('That user is not in this server.');

    assertCanModerate(interaction, member);
    if (!member.kickable) throw new UserError(`I can't kick ${member}. Is my role above theirs?`);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const notified = await notifyUser(member.user, interaction.guild, 'kick', reason);
    await member.kick(auditReason(interaction.user, reason));

    const record = await createCase(interaction.guild, {
      type: 'kick',
      target: member.user,
      moderator: interaction.user,
      reason,
    });
    await interaction.editReply({
      embeds: [actionSummary('Kicked', member.user, record, notified)],
    });
  },
});
