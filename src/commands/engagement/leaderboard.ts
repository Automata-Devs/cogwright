import { InteractionContextType, SlashCommandBuilder, userMention } from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';
import { levelFromXp } from '#lib/leveling.ts';
import { getLeaderboard } from '#services/leveling.ts';

export default defineCommand({
  category: 'Engagement',
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Show the most active members.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const rows = await getLeaderboard(interaction.guildId);
    const lines = rows.map(
      ({ userId, xp }, i) =>
        `**${i + 1}.** ${userMention(userId)} · Level ${levelFromXp(xp).level} · ${xp.toLocaleString()} XP`,
    );

    return interaction.reply({
      embeds: [
        embed(lines.join('\n') || 'Nobody has earned XP yet.').setAuthor({
          name: `${interaction.guild.name} leaderboard`,
          iconURL: interaction.guild.iconURL() ?? undefined,
        }),
      ],
    });
  },
});
