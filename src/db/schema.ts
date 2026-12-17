import {
  boolean,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/** Discord IDs are 64-bit integers: stored as `bigint`, handled as strings. */
const snowflake = customType<{ data: string; driverData: string }>({
  dataType: () => 'bigint',
  fromDriver: String,
});

const timestamptz = () => timestamp({ withTimezone: true });

export const guildSettings = pgTable('guild_settings', {
  guildId: snowflake().primaryKey(),
  modLogChannelId: snowflake(),
  welcomeChannelId: snowflake(),
  welcomeMessage: text(),
  autoRoleId: snowflake(),
  levelingEnabled: boolean().notNull().default(true),
  levelUpChannelId: snowflake(),
  caseCount: integer().notNull().default(0),
  updatedAt: timestamptz()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const caseType = pgEnum('case_type', [
  'warn',
  'timeout',
  'untimeout',
  'kick',
  'ban',
  'unban',
]);

export const modCases = pgTable(
  'mod_cases',
  {
    guildId: snowflake().notNull(),
    caseNumber: integer().notNull(),
    type: caseType().notNull(),
    targetId: snowflake().notNull(),
    moderatorId: snowflake().notNull(),
    reason: text(),
    expiresAt: timestamptz(),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.caseNumber] }), index().on(t.guildId, t.targetId)],
);

export const memberXp = pgTable(
  'member_xp',
  {
    guildId: snowflake().notNull(),
    userId: snowflake().notNull(),
    xp: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.userId] }), index().on(t.guildId, t.xp.desc())],
);

export const levelRewards = pgTable(
  'level_rewards',
  {
    guildId: snowflake().notNull(),
    level: integer().notNull(),
    roleId: snowflake().notNull(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.level] })],
);

export const reminders = pgTable(
  'reminders',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    guildId: snowflake().notNull(),
    channelId: snowflake().notNull(),
    userId: snowflake().notNull(),
    content: text().notNull(),
    dueAt: timestamptz().notNull(),
    createdAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [index().on(t.dueAt), index().on(t.userId)],
);

export type GuildSettings = typeof guildSettings.$inferSelect;
export type ModCase = typeof modCases.$inferSelect;
export type CaseType = ModCase['type'];
