import { InteractionContextType, SlashCommandBuilder } from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Show a user's avatar.")
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('user').setDescription('Whose avatar (defaults to you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member =
      interaction.options.getMember('user') ??
      (user === interaction.user ? interaction.member : null);

    const url = (member ?? user).displayAvatarURL({ size: 4096 });
    const links = (['png', 'webp'] as const)
      .map(
        (extension) =>
          `[${extension.toUpperCase()}](${(member ?? user).displayAvatarURL({ size: 4096, extension })})`,
      )
      .join(' · ');

    return interaction.reply({
      embeds: [
        embed(links)
          .setAuthor({ name: member?.displayName ?? user.displayName })
          .setImage(url),
      ],
    });
  },
});
