import type { GuildMember } from 'discord.js';
import { logger } from '#lib/logger.ts';
import { getSettings } from './settings.ts';

export const DEFAULT_WELCOME = 'Welcome to **{server}**, {user}!';

const render = (template: string, member: GuildMember) =>
  template
    .replaceAll('{user}', `${member}`)
    .replaceAll('{username}', member.user.username)
    .replaceAll('{server}', member.guild.name)
    .replaceAll('{count}', member.guild.memberCount.toLocaleString());

export async function welcomeMember(member: GuildMember) {
  if (member.user.bot) return;
  const settings = await getSettings(member.guild.id);
  const log = logger.child({ guildId: member.guild.id });

  if (settings.autoRoleId) {
    await member.roles
      .add(settings.autoRoleId, 'Auto role')
      .catch((err) => log.warn({ err }, 'Failed to assign auto role'));
  }

  if (settings.welcomeChannelId) {
    const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
    if (!channel?.isSendable()) return;
    await channel
      .send({
        content: render(settings.welcomeMessage ?? DEFAULT_WELCOME, member),
        allowedMentions: { users: [member.id] },
      })
      .catch((err) => log.warn({ err }, 'Failed to send welcome message'));
  }
}
