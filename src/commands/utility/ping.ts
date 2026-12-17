import { InteractionContextType, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check if the bot is responsive.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const { resource } = await interaction.reply({
      embeds: [embed('Pinging…')],
      flags: MessageFlags.Ephemeral,
      withResponse: true,
    });
    const roundtrip =
      (resource?.message?.createdTimestamp ?? Date.now()) - interaction.createdTimestamp;

    await interaction.editReply({
      embeds: [
        embed().addFields(
          { name: 'Roundtrip', value: `${roundtrip}ms`, inline: true },
          { name: 'Gateway', value: `${interaction.client.ws.ping}ms`, inline: true },
        ),
      ],
    });
  },
});
