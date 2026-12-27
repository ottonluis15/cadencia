import { describe, expect, it } from 'vitest';
import {
  adjustEndTimestamp,
  computeRemainingMs,
  formatClock,
  formatDurationLabel,
} from '../timer';

describe('timer utilities', () => {
  it('computes remaining ms from timestamps accurately even after background gap', () => {
    const start = 1_000_000;
    const end = start + 60_000;
    expect(computeRemainingMs(end, null, start + 15_000)).toBe(45_000);
    expect(computeRemainingMs(end, null, start + 75_000)).toBe(0);
    expect(computeRemainingMs(null, 22_000, start + 999_000)).toBe(22_000);
  });

  it('adjusts running and paused countdowns clamped at zero', () => {
    const now = 500_000;
    const running = adjustEndTimestamp(now + 30_000, null, 15, now);
    expect(running.endTimestampMs).toBe(now + 45_000);

    const clamped = adjustEndTimestamp(now + 10_000, null, -15, now);
    expect(clamped.endTimestampMs).toBe(now);

    const paused = adjustEndTimestamp(null, 20_000, -15, now);
    expect(paused.pausedRemainingMs).toBe(5_000);
  });

  it('formats clocks and human duration labels', () => {
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(3661)).toBe('1:01:01');
    expect(formatDurationLabel(45)).toBe('45 s');
    expect(formatDurationLabel(120)).toBe('2 min');
    expect(formatDurationLabel(125)).toBe('2 min 5 s');
  });
});
