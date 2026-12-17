import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { levelFromXp, randomXp, XP_MAX, XP_MIN, xpToNext } from '#lib/leveling.ts';

describe('levelFromXp', () => {
  it('starts at level 0', () => {
    assert.deepEqual(levelFromXp(0), { level: 0, progress: 0, required: 100 });
  });

  it('levels up exactly at the threshold', () => {
    assert.equal(levelFromXp(99).level, 0);
    assert.equal(levelFromXp(100).level, 1);
    assert.deepEqual(levelFromXp(100), { level: 1, progress: 0, required: xpToNext(1) });
  });

  it('accumulates thresholds across levels', () => {
    const toLevel5 = [0, 1, 2, 3, 4].reduce((sum, level) => sum + xpToNext(level), 0);
    assert.equal(levelFromXp(toLevel5 - 1).level, 4);
    assert.equal(levelFromXp(toLevel5).level, 5);
  });
});

describe('randomXp', () => {
  it('stays within bounds', () => {
    for (let i = 0; i < 1_000; i++) {
      const xp = randomXp();
      assert.ok(xp >= XP_MIN && xp <= XP_MAX);
    }
  });
});
