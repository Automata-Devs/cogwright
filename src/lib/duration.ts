const UNITS = { w: 604_800_000, d: 86_400_000, h: 3_600_000, m: 60_000, s: 1_000 } as const;
type Unit = keyof typeof UNITS;

const VALID = /^(\d+[wdhms])+$/;
const PART = /(\d+)([wdhms])/g;

/** Parses compact durations like `90s`, `10m` or `1d12h` into milliseconds. */
export function parseDuration(input: string): number | null {
  const value = input.replaceAll(/\s+/g, '').toLowerCase();
  if (!VALID.test(value)) return null;

  let total = 0;
  for (const [, amount, unit] of value.matchAll(PART))
    total += Number(amount) * UNITS[unit as Unit];
  return total > 0 && Number.isSafeInteger(total) ? total : null;
}

export function formatDuration(ms: number): string {
  const parts: string[] = [];
  let rest = ms;
  for (const [unit, size] of Object.entries(UNITS)) {
    const amount = Math.floor(rest / size);
    if (amount) parts.push(`${amount}${unit}`);
    rest %= size;
  }
  return parts.join(' ') || '0s';
}
