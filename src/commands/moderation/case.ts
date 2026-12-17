import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TimestampStyles,
  time,
  userMention,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { embed, truncate } from '#lib/embeds.ts';
import { caseEmbed, caseLabel, getCase, listCases } from '#services/moderation.ts';

export default defineCommand({
  category: 'Moderation',
  data: new SlashCommandBuilder()
    .setName('case')
    .setDescription('Look up moderation cases.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName('view')
        .setDescription('Show a single case.')
        .addIntegerOption((o) =>
          o.setName('number').setDescription('Case number').setMinValue(1).setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('list')
        .setDescription('Show recent cases.')
        .addUserOption((o) => o.setName('user').setDescription('Only cases for this user')),
    ),

  async execute(interaction) {
    const { guildId, options } = interaction;

    if (options.getSubcommand() === 'view') {
      const record = await getCase(guildId, options.getInteger('number', true));
      if (!record) throw new UserError('No case with that number.');
      return interaction.reply({ embeds: [caseEmbed(record)], flags: MessageFlags.Ephemeral });
    }

    const user = options.getUser('user');
    const cases = await listCases(guildId, user?.id);
    const lines = cases.map(
      (c) =>
        `**#${c.caseNumber}** ${caseLabel(c.type)} · ${user ? '' : `${userMention(c.targetId)} · `}${time(c.createdAt, TimestampStyles.RelativeTime)} · ${truncate(c.reason ?? 'No reason provided', 100)}`,
    );

    return interaction.reply({
      embeds: [
        embed(lines.join('\n') || 'No cases yet.').setTitle(
          user ? `Recent cases for ${user.username}` : 'Recent cases',
        ),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
});
