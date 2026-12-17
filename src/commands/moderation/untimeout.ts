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
    .setName('untimeout')
    .setDescription("Remove a member's timeout.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('member').setDescription('Member').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(500)),

  async execute(interaction) {
    const member = interaction.options.getMember('member');
    const reason = interaction.options.getString('reason');
    if (!member) throw new UserError('That user is not in this server.');
    if (!member.isCommunicationDisabled()) throw new UserError(`${member} is not timed out.`);

    assertCanModerate(interaction, member);
    if (!member.moderatable) {
      throw new UserError(`I can't manage ${member}. Is my role above theirs?`);
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    await member.timeout(null, auditReason(interaction.user, reason));
    const notified = await notifyUser(member.user, interaction.guild, 'untimeout', reason);

    const record = await createCase(interaction.guild, {
      type: 'untimeout',
      target: member.user,
      moderator: interaction.user,
      reason,
    });
    await interaction.editReply({
      embeds: [actionSummary('Removed timeout for', member.user, record, notified)],
    });
  },
});
