import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  version as djsVersion,
  InteractionContextType,
  OAuth2Scopes,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TimestampStyles,
  time,
} from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';
import pkg from '../../../package.json' with { type: 'json' };

const INVITE_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.ManageMessages,
  PermissionFlagsBits.ManageRoles,
  PermissionFlagsBits.KickMembers,
  PermissionFlagsBits.BanMembers,
  PermissionFlagsBits.ModerateMembers,
];

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('about')
    .setDescription('Information about the bot.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const { client } = interaction;
    const invite = client.generateInvite({
      scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands],
      permissions: INVITE_PERMISSIONS,
    });

    return interaction.reply({
      embeds: [
        embed(pkg.description)
          .setAuthor({ name: client.user.username, iconURL: client.user.displayAvatarURL() })
          .addFields(
            { name: 'Version', value: pkg.version, inline: true },
            { name: 'Servers', value: client.guilds.cache.size.toLocaleString(), inline: true },
            {
              name: 'Online since',
              value: time(client.readyAt, TimestampStyles.RelativeTime),
              inline: true,
            },
            {
              name: 'Memory',
              value: `${Math.round(process.memoryUsage.rss() / 1024 / 1024)} MB`,
              inline: true,
            },
            { name: 'Runtime', value: `Node ${process.versions.node}`, inline: true },
            { name: 'Library', value: `discord.js ${djsVersion}`, inline: true },
          )
          .setFooter({ text: `Built by ${pkg.author}` }),
      ],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setLabel('Add to server').setStyle(ButtonStyle.Link).setURL(invite),
        ),
      ],
    });
  },
});
