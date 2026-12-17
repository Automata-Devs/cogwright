import { InteractionContextType, SlashCommandBuilder, TimestampStyles, time } from 'discord.js';
import { defineCommand } from '#lib/command.ts';
import { Color, embed } from '#lib/embeds.ts';

const MAX_ROLES = 15;

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('user-info')
    .setDescription('Show information about a user.')
    .setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName('user').setDescription('Who (defaults to you)')),

  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member =
      interaction.options.getMember('user') ??
      (user === interaction.user ? interaction.member : null);

    const info = embed(undefined, member?.displayColor || Color.brand)
      .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
      .setThumbnail((member ?? user).displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'ID', value: `\`${user.id}\``, inline: true },
        {
          name: 'Account created',
          value: time(user.createdAt, TimestampStyles.RelativeTime),
          inline: true,
        },
      );

    if (member) {
      const roles = member.roles.cache
        .filter((role) => role.id !== interaction.guildId)
        .sort((a, b) => b.position - a.position)
        .map(String);

      if (member.joinedAt) {
        info.addFields({
          name: 'Joined server',
          value: time(member.joinedAt, TimestampStyles.RelativeTime),
          inline: true,
        });
      }
      if (member.premiumSince) {
        info.addFields({
          name: 'Boosting since',
          value: time(member.premiumSince, TimestampStyles.RelativeTime),
          inline: true,
        });
      }
      info.addFields({
        name: `Roles (${roles.length})`,
        value: roles.length
          ? roles.slice(0, MAX_ROLES).join(' ') +
            (roles.length > MAX_ROLES ? ` +${roles.length - MAX_ROLES} more` : '')
          : 'None',
      });
    }

    return interaction.reply({ embeds: [info] });
  },
});
