import { eq } from 'drizzle-orm';
import { db } from '#db/index.ts';
import {
  type GuildSettings,
  guildSettings,
  levelRewards,
  memberXp,
  modCases,
  reminders,
} from '#db/schema.ts';

type SettingsPatch = Partial<Omit<GuildSettings, 'guildId' | 'caseCount' | 'updatedAt'>>;

// Settings are read on every message (leveling), so keep them in memory.
const cache = new Map<string, GuildSettings>();

const defaults = (guildId: string): GuildSettings => ({
  guildId,
  modLogChannelId: null,
  welcomeChannelId: null,
  welcomeMessage: null,
  autoRoleId: null,
  levelingEnabled: true,
  levelUpChannelId: null,
  caseCount: 0,
  updatedAt: new Date(0),
});

export async function getSettings(guildId: string): Promise<GuildSettings> {
  const cached = cache.get(guildId);
  if (cached) return cached;

  const [row] = await db.select().from(guildSettings).where(eq(guildSettings.guildId, guildId));
  const settings = row ?? defaults(guildId);
  cache.set(guildId, settings);
  return settings;
}

export async function updateSettings(guildId: string, patch: SettingsPatch) {
  const [row] = await db
    .insert(guildSettings)
    .values({ guildId, ...patch })
    .onConflictDoUpdate({ target: guildSettings.guildId, set: patch })
    .returning();
  if (row) cache.set(guildId, row);
  return row;
}

/** Removes everything stored for a guild. Called when the bot leaves it. */
export async function deleteGuildData(guildId: string) {
  cache.delete(guildId);
  await db.transaction(async (tx) => {
    for (const table of [guildSettings, modCases, memberXp, levelRewards, reminders]) {
      await tx.delete(table).where(eq(table.guildId, guildId));
    }
  });
}
