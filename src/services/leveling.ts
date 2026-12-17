import type { GuildMember, Message } from 'discord.js';
import { and, count, desc, eq, gt, lte, sql } from 'drizzle-orm';
import { db } from '#db/index.ts';
import { levelRewards, memberXp } from '#db/schema.ts';
import { levelFromXp, randomXp, XP_COOLDOWN_MS } from '#lib/leveling.ts';
import { logger } from '#lib/logger.ts';
import { getSettings } from './settings.ts';

const cooldowns = new Map<string, number>();

// Drop expired cooldowns so the map stays proportional to active chatters.
setInterval(() => {
  const cutoff = Date.now() - XP_COOLDOWN_MS;
  for (const [key, at] of cooldowns) if (at < cutoff) cooldowns.delete(key);
}, XP_COOLDOWN_MS * 5).unref();

export async function handleMessageXp(message: Message<true>) {
  const key = `${message.guildId}:${message.author.id}`;
  const now = Date.now();
  if (now - (cooldowns.get(key) ?? 0) < XP_COOLDOWN_MS) return;
  cooldowns.set(key, now);

  const settings = await getSettings(message.guildId);
  if (!settings.levelingEnabled) return;

  const gained = randomXp();
  const [row] = await db
    .insert(memberXp)
    .values({ guildId: message.guildId, userId: message.author.id, xp: gained })
    .onConflictDoUpdate({
      target: [memberXp.guildId, memberXp.userId],
      set: { xp: sql`${memberXp.xp} + ${gained}` },
    })
    .returning({ xp: memberXp.xp });
  if (!row) return;

  const before = levelFromXp(row.xp - gained).level;
  const { level } = levelFromXp(row.xp);
  if (level <= before) return;

  const channel = settings.levelUpChannelId
    ? message.guild.channels.cache.get(settings.levelUpChannelId)
    : message.channel;
  if (channel?.isSendable()) {
    await channel.send(`${message.author} reached **level ${level}**!`);
  }
  if (message.member) await grantRewards(message.member, level);
}

/** Gives every reward role up to `level` the member doesn't already have. */
async function grantRewards(member: GuildMember, level: number) {
  const rewards = await db
    .select({ roleId: levelRewards.roleId })
    .from(levelRewards)
    .where(and(eq(levelRewards.guildId, member.guild.id), lte(levelRewards.level, level)));

  const missing = rewards
    .map((r) => r.roleId)
    .filter((id) => !member.roles.cache.has(id) && member.guild.roles.cache.get(id)?.editable);
  if (!missing.length) return;

  await member.roles
    .add(missing, `Reached level ${level}`)
    .catch((err) =>
      logger.warn({ err, guildId: member.guild.id }, 'Failed to grant level rewards'),
    );
}

export async function getRank(guildId: string, userId: string) {
  const [row] = await db
    .select({ xp: memberXp.xp })
    .from(memberXp)
    .where(and(eq(memberXp.guildId, guildId), eq(memberXp.userId, userId)));
  if (!row) return null;

  const [ahead] = await db
    .select({ value: count() })
    .from(memberXp)
    .where(and(eq(memberXp.guildId, guildId), gt(memberXp.xp, row.xp)));
  return { xp: row.xp, rank: (ahead?.value ?? 0) + 1 };
}

export const getLeaderboard = (guildId: string, limit = 10) =>
  db
    .select({ userId: memberXp.userId, xp: memberXp.xp })
    .from(memberXp)
    .where(eq(memberXp.guildId, guildId))
    .orderBy(desc(memberXp.xp))
    .limit(limit);

export const listRewards = (guildId: string) =>
  db
    .select()
    .from(levelRewards)
    .where(eq(levelRewards.guildId, guildId))
    .orderBy(levelRewards.level);

export const setReward = (guildId: string, level: number, roleId: string) =>
  db
    .insert(levelRewards)
    .values({ guildId, level, roleId })
    .onConflictDoUpdate({ target: [levelRewards.guildId, levelRewards.level], set: { roleId } });

export const removeReward = (guildId: string, level: number) =>
  db
    .delete(levelRewards)
    .where(and(eq(levelRewards.guildId, guildId), eq(levelRewards.level, level)))
    .returning();
