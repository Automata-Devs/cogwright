import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { formatDuration, parseDuration } from '#lib/duration.ts';
import {
  actionSummary,
  assertCanModerate,
  auditReason,
  createCase,
  notifyUser,
} from '#services/moderation.ts';

const MAX_TIMEOUT_MS = 28 * 86_400_000;

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Temporarily stop a member from chatting.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) =>
      o.setName('member').setDescription('Member to time out').setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('duration')
        .setDescription('How long, e.g. 10m, 2h, 7d (max 28d)')
        .setRequired(true),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(500)),

  async execute(interaction) {
    const member = interaction.options.getMember('member');
    const reason = interaction.options.getString('reason');
    const duration = parseDuration(interaction.options.getString('duration', true));
    if (!member) throw new UserError('That user is not in this server.');
    if (!duration || duration > MAX_TIMEOUT_MS) {
      throw new UserError('Use a duration like `10m`, `2h` or `7d`, up to 28 days.');
    }

    assertCanModerate(interaction, member);
    if (!member.moderatable) {
      throw new UserError(`I can't time out ${member}. Is my role above theirs?`);
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    await member.timeout(duration, auditReason(interaction.user, reason));
    const expiresAt = new Date(Date.now() + duration);
    const notified = await notifyUser(member.user, interaction.guild, 'timeout', reason, expiresAt);

    const record = await createCase(interaction.guild, {
      type: 'timeout',
      target: member.user,
      moderator: interaction.user,
      reason,
      expiresAt,
    });
    await interaction.editReply({
      embeds: [
        actionSummary(`Timed out (${formatDuration(duration)})`, member.user, record, notified),
      ],
    });
  },
});
