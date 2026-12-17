import { type GuildMember, PermissionFlagsBits, type Role } from 'discord.js';
import { UserError } from './command.ts';

const PRIVILEGED =
  PermissionFlagsBits.Administrator |
  PermissionFlagsBits.ManageGuild |
  PermissionFlagsBits.ManageRoles |
  PermissionFlagsBits.ManageChannels |
  PermissionFlagsBits.ManageMessages |
  PermissionFlagsBits.ManageWebhooks |
  PermissionFlagsBits.ManageNicknames |
  PermissionFlagsBits.BanMembers |
  PermissionFlagsBits.KickMembers |
  PermissionFlagsBits.ModerateMembers |
  PermissionFlagsBits.MentionEveryone;

/** Why `role` can't be handed out automatically, or `null` if it can. */
export function unassignableReason(role: Role): string | null {
  if (role.managed || role.id === role.guild.id) return `${role} is managed by Discord.`;
  if (role.permissions.any(PRIVILEGED)) return `${role} has moderator permissions.`;
  if (!role.editable) return `${role} is above my highest role.`;
  return null;
}

/** Ensures the bot can hand out `role`, and that `actor` isn't granting above their own rank. */
export function assertAssignable(role: Role, actor: GuildMember) {
  const reason = unassignableReason(role);
  if (reason) throw new UserError(reason);
  if (actor.id !== actor.guild.ownerId && role.comparePositionTo(actor.roles.highest) >= 0) {
    throw new UserError(`${role} is not below your highest role.`);
  }
}
