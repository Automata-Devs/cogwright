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
    .setName('ban')
    .setDescription('Ban a user from the server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('user').setDescription('User to ban').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(500))
    .addIntegerOption((o) =>
      o
        .setName('delete_messages')
        .setDescription('Delete their recent messages')
        .addChoices(
          { name: 'Previous hour', value: 3_600 },
          { name: 'Previous 24 hours', value: 86_400 },
          { name: 'Previous 7 days', value: 604_800 },
        ),
    ),

  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const member = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason');

    if (member) {
      assertCanModerate(interaction, member);
      if (!member.bannable) throw new UserError(`I can't ban ${member}. Is my role above theirs?`);
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // DM first: once banned, we usually no longer share a server with them.
    const notified = member ? await notifyUser(user, interaction.guild, 'ban', reason) : true;
    await interaction.guild.members.ban(user, {
      reason: auditReason(interaction.user, reason),
      deleteMessageSeconds: interaction.options.getInteger('delete_messages') ?? 0,
    });

    const record = await createCase(interaction.guild, {
      type: 'ban',
      target: user,
      moderator: interaction.user,
      reason,
    });
    await interaction.editReply({ embeds: [actionSummary('Banned', user, record, notified)] });
  },
});
