import { InteractionContextType, SlashCommandBuilder } from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';
import { levelFromXp } from '#lib/leveling.ts';
import { getRank } from '#services/leveling.ts';

const BAR_LENGTH = 16;

const progressBar = (value: number, max: number) => {
  const filled = Math.round((value / max) * BAR_LENGTH);
  return `${'█'.repeat(filled)}${'░'.repeat(BAR_LENGTH - filled)}`;
};

export default defineCommand({
  category: 'Engagement',
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show a level and XP.')
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('user').setDescription('Whose rank (defaults to you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    if (user.bot) throw new UserError("Bots don't earn XP.");

    const stats = await getRank(interaction.guildId, user.id);
    if (!stats) throw new UserError(`${user} hasn't earned any XP yet.`);

    const { level, progress, required } = levelFromXp(stats.xp);
    return interaction.reply({
      embeds: [
        embed(
          `${progressBar(progress, required)}\n${progress.toLocaleString()} / ${required.toLocaleString()} XP to level ${level + 1}`,
        )
          .setAuthor({ name: user.displayName, iconURL: user.displayAvatarURL() })
          .addFields(
            { name: 'Rank', value: `#${stats.rank}`, inline: true },
            { name: 'Level', value: `${level}`, inline: true },
            { name: 'Total XP', value: stats.xp.toLocaleString(), inline: true },
          ),
      ],
    });
  },
});
