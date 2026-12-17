import { type Client, TimestampStyles, time, userMention } from 'discord.js';
import { and, asc, count, eq, inArray, lte } from 'drizzle-orm';
import { db } from '#db/index.ts';
import { reminders } from '#db/schema.ts';
import { logger } from '#lib/logger.ts';

export const MAX_REMINDERS_PER_USER = 25;
const POLL_INTERVAL_MS = 10_000;
const BATCH_SIZE = 50;

type NewReminder = typeof reminders.$inferInsert;

export async function createReminder(reminder: NewReminder) {
  const [active] = await db
    .select({ value: count() })
    .from(reminders)
    .where(eq(reminders.userId, reminder.userId));
  if ((active?.value ?? 0) >= MAX_REMINDERS_PER_USER) return null;

  const [row] = await db.insert(reminders).values(reminder).returning();
  return row;
}

export const listReminders = (userId: string) =>
  db.select().from(reminders).where(eq(reminders.userId, userId)).orderBy(asc(reminders.dueAt));

export async function deleteReminder(userId: string, id: number) {
  const rows = await db
    .delete(reminders)
    .where(and(eq(reminders.id, id), eq(reminders.userId, userId)))
    .returning({ id: reminders.id });
  return rows.length > 0;
}

/** Atomically claims due reminders. SKIP LOCKED keeps it safe across multiple instances. */
function claimDue() {
  const due = db
    .select({ id: reminders.id })
    .from(reminders)
    .where(lte(reminders.dueAt, new Date()))
    .orderBy(asc(reminders.dueAt))
    .limit(BATCH_SIZE)
    .for('update', { skipLocked: true });
  return db.delete(reminders).where(inArray(reminders.id, due)).returning();
}

async function deliver(client: Client, reminder: typeof reminders.$inferSelect) {
  const content = `${userMention(reminder.userId)}, you asked me to remind you ${time(reminder.createdAt, TimestampStyles.RelativeTime)}:\n>>> ${reminder.content}`;
  const allowedMentions = { users: [reminder.userId] };

  const channel = client.channels.cache.get(reminder.channelId);
  if (channel?.isSendable()) {
    const sent = await channel.send({ content, allowedMentions }).catch(() => null);
    if (sent) return;
  }
  // Channel is gone or unusable: fall back to a DM.
  await client.users.send(reminder.userId, { content, allowedMentions });
}

export function startReminderLoop(client: Client) {
  let timer: NodeJS.Timeout;

  const tick = async () => {
    try {
      const due = await claimDue();
      const results = await Promise.allSettled(due.map((r) => deliver(client, r)));
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed) logger.warn({ failed }, 'Some reminders could not be delivered');
      // A full batch means there's likely a backlog; drain it without waiting.
      timer = setTimeout(tick, due.length === BATCH_SIZE ? 0 : POLL_INTERVAL_MS);
    } catch (err) {
      logger.error({ err }, 'Reminder loop failed');
      timer = setTimeout(tick, POLL_INTERVAL_MS);
    }
  };

  timer = setTimeout(tick, POLL_INTERVAL_MS);
  return () => clearTimeout(timer);
}
