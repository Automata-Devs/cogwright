import {
  ChannelType,
  InteractionContextType,
  SlashCommandBuilder,
  TimestampStyles,
  time,
  userMention,
} from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('server-info')
    .setDescription('Show information about this server.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const { guild } = interaction;
    const channels = guild.channels.cache;
    const text = channels.filter(
      (c) => c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement,
    ).size;
    const voice = channels.filter((c) => c.isVoiceBased()).size;

    const info = embed(guild.description ?? undefined)
      .setAuthor({ name: guild.name, iconURL: guild.iconURL() ?? undefined })
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: 'Owner', value: userMention(guild.ownerId), inline: true },
        {
          name: 'Created',
          value: time(guild.createdAt, TimestampStyles.RelativeTime),
          inline: true,
        },
        { name: 'Members', value: guild.memberCount.toLocaleString(), inline: true },
        { name: 'Channels', value: `${text} text · ${voice} voice`, inline: true },
        { name: 'Roles', value: `${guild.roles.cache.size - 1}`, inline: true },
        {
          name: 'Boosts',
          value: `${guild.premiumSubscriptionCount ?? 0} (tier ${guild.premiumTier})`,
          inline: true,
        },
      )
      .setFooter({ text: `ID ${guild.id}` });

    const banner = guild.bannerURL({ size: 1024 });
    if (banner) info.setImage(banner);

    return interaction.reply({ embeds: [info] });
  },
});
