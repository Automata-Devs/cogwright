import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDuration, parseDuration } from '#lib/duration.ts';

describe('parseDuration', () => {
  it('parses single units', () => {
    assert.equal(parseDuration('30s'), 30_000);
    assert.equal(parseDuration('10m'), 600_000);
    assert.equal(parseDuration('2h'), 7_200_000);
    assert.equal(parseDuration('1d'), 86_400_000);
    assert.equal(parseDuration('1w'), 604_800_000);
  });

  it('combines units and ignores case and spacing', () => {
    assert.equal(parseDuration('1h30m'), 5_400_000);
    assert.equal(parseDuration(' 1D 12H '), 129_600_000);
  });

  it('rejects invalid input', () => {
    for (const input of ['', '10', 'm', 'abc', '10x', '-5m', '1.5h', '0m']) {
      assert.equal(parseDuration(input), null, input);
    }
  });
});

describe('formatDuration', () => {
  it('formats compactly', () => {
    assert.equal(formatDuration(5_400_000), '1h 30m');
    assert.equal(formatDuration(694_800_000), '1w 1d 1h');
    assert.equal(formatDuration(0), '0s');
  });

  it('round-trips with parseDuration', () => {
    assert.equal(parseDuration(formatDuration(129_600_000)), 129_600_000);
  });
});
