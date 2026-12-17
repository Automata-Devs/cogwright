export const XP_COOLDOWN_MS = 60_000;
export const XP_MIN = 15;
export const XP_MAX = 25;

/** XP needed to advance from `level` to `level + 1`. */
export const xpToNext = (level: number) => 5 * level ** 2 + 50 * level + 100;

export function levelFromXp(totalXp: number) {
  let level = 0;
  let remaining = totalXp;
  while (remaining >= xpToNext(level)) {
    remaining -= xpToNext(level);
    level++;
  }
  return { level, progress: remaining, required: xpToNext(level) };
}

export const randomXp = () => XP_MIN + Math.floor(Math.random() * (XP_MAX - XP_MIN + 1));
