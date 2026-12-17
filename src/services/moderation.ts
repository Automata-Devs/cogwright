import {
  type ChatInputCommandInteraction,
  type Guild,
  type GuildMember,
  TimestampStyles,
  time,
  type User,
  userMention,
} from 'discord.js';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '#db/index.ts';
import { type CaseType, guildSettings, type ModCase, modCases } from '#db/schema.ts';
import { UserError } from '#lib/command.ts';
import { Color, embed, truncate } from '#lib/embeds.ts';
import { logger } from '#lib/logger.ts';
import { getSettings } from './settings.ts';

const CASE_STYLE: Record<CaseType, { label: string; past: string; color: number }> = {
  warn: { label: 'Warn', past: 'warned', color: Color.warning },
  timeout: { label: 'Timeout', past: 'timed out', color: Color.warning },
  untimeout: { label: 'Timeout removed', past: 'had your timeout removed', color: Color.success },
  kick: { label: 'Kick', past: 'kicked', color: Color.danger },
  ban: { label: 'Ban', past: 'banned', color: Color.danger },
  unban: { label: 'Unban', past: 'unbanned', color: Color.success },
};

export const caseLabel = (type: CaseType) => CASE_STYLE[type].label;

/** Throws if the invoking moderator may not act on `target`. */
export function assertCanModerate(
  interaction: ChatInputCommandInteraction<'cached'>,
  target: GuildMember,
) {
  const { guild, member: moderator } = interaction;
  if (target.id === moderator.id) throw new UserError("You can't moderate yourself.");
  if (target.id === interaction.client.user.id) throw new UserError("I can't moderate myself.");
  if (target.id === guild.ownerId) throw new UserError("You can't moderate the server owner.");
  if (
    moderator.id !== guild.ownerId &&
    target.roles.highest.comparePositionTo(moderator.roles.highest) >= 0
  ) {
    throw new UserError(`${target} has an equal or higher role than you.`);
  }
}

export const auditReason = (moderator: User, reason: string | null) =>
  truncate(`${moderator.username}: ${reason ?? 'No reason provided'}`, 512);

/** Best-effort DM to the affected user. Returns whether it was delivered. */
export async function notifyUser(
  user: User,
  guild: Guild,
  type: CaseType,
  reason: string | null,
  expiresAt?: Date,
) {
  const lines = [`You were ${CASE_STYLE[type].past} in **${guild.name}**.`];
  if (reason) lines.push(`**Reason:** ${reason}`);
  if (expiresAt) lines.push(`**Expires:** ${time(expiresAt, TimestampStyles.RelativeTime)}`);

  return user
    .send({ embeds: [embed(lines.join('\n'), CASE_STYLE[type].color)] })
    .then(() => true)
    .catch(() => false);
}

interface NewCase {
  type: CaseType;
  target: User;
  moderator: User;
  reason: string | null;
  expiresAt?: Date;
}

/** Records a case with the next per-guild case number and posts it to the mod log. */
export async function createCase(guild: Guild, data: NewCase): Promise<ModCase> {
  const record = await db.transaction(async (tx) => {
    // Row-locks the guild's counter, so concurrent cases never share a number.
    const [counter] = await tx
      .insert(guildSettings)
      .values({ guildId: guild.id, caseCount: 1 })
      .onConflictDoUpdate({
        target: guildSettings.guildId,
        set: { caseCount: sql`${guildSettings.caseCount} + 1` },
      })
      .returning({ caseCount: guildSettings.caseCount });

    const [row] = await tx
      .insert(modCases)
      .values({
        guildId: guild.id,
        caseNumber: counter?.caseCount ?? 1,
        type: data.type,
        targetId: data.target.id,
        moderatorId: data.moderator.id,
        reason: data.reason,
        expiresAt: data.expiresAt,
      })
      .returning();
    return row as ModCase;
  });

  postToModLog(guild, record, data.target).catch((err) =>
    logger.warn({ err, guildId: guild.id }, 'Failed to post to mod log'),
  );
  return record;
}

export function caseEmbed(record: ModCase, target?: User) {
  const { label, color } = CASE_STYLE[record.type];
  const builder = embed(undefined, color)
    .setAuthor({
      name: `${label} · Case #${record.caseNumber}`,
      iconURL: target?.displayAvatarURL(),
    })
    .addFields(
      {
        name: 'User',
        value: `${userMention(record.targetId)} \`${record.targetId}\``,
        inline: true,
      },
      { name: 'Moderator', value: userMention(record.moderatorId), inline: true },
      { name: 'Reason', value: record.reason ?? 'No reason provided' },
    )
    .setTimestamp(record.createdAt);

  if (record.expiresAt) {
    builder.addFields({
      name: 'Expires',
      value: time(record.expiresAt, TimestampStyles.RelativeTime),
    });
  }
  return builder;
}

async function postToModLog(guild: Guild, record: ModCase, target: User) {
  const { modLogChannelId } = await getSettings(guild.id);
  if (!modLogChannelId) return;

  const channel = guild.channels.cache.get(modLogChannelId);
  if (!channel?.isSendable()) return;

  await channel.send({ embeds: [caseEmbed(record, target)] });
}

export async function getCase(guildId: string, caseNumber: number) {
  const [row] = await db
    .select()
    .from(modCases)
    .where(and(eq(modCases.guildId, guildId), eq(modCases.caseNumber, caseNumber)));
  return row;
}

export function listCases(guildId: string, targetId?: string, limit = 10) {
  return db
    .select()
    .from(modCases)
    .where(
      targetId
        ? and(eq(modCases.guildId, guildId), eq(modCases.targetId, targetId))
        : eq(modCases.guildId, guildId),
    )
    .orderBy(desc(modCases.caseNumber))
    .limit(limit);
}

export const actionSummary = (action: string, user: User, record: ModCase, notified = true) =>
  embed(
    `${action} ${user} · Case #${record.caseNumber}${notified ? '' : '\nThey could not be notified by DM.'}`,
    Color.success,
  );
