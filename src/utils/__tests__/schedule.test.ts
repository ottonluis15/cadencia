import { describe, expect, it } from 'vitest';
import {
  formatDaysOfWeek,
  getCurrentWeekDays,
  getDayWorkoutHeading,
  getLocalDateKey,
  isWorkoutScheduledForDay,
} from '../schedule';

describe('schedule utilities', () => {
  it('builds a Sunday-to-Saturday local week with today highlighted', () => {
    const wed = new Date(2026, 11, 23, 23, 45); // Wednesday night local time
    const days = getCurrentWeekDays(wed);

    expect(days).toHaveLength(7);
    expect(days[0].dayOfWeek).toBe(0);
    expect(days[0].shortLabel).toBe('Dom');
    expect(days[0].dateKey).toBe('2026-12-20');
    expect(days[6].dayOfWeek).toBe(6);
    expect(days[6].shortLabel).toBe('Sáb');
    expect(days[6].dateKey).toBe('2026-12-26');
    expect(days[3].isToday).toBe(true);
    expect(getLocalDateKey(wed)).toBe('2026-12-23');
    expect(getDayWorkoutHeading(days[3])).toBe('Treino de hoje');
    expect(getDayWorkoutHeading(days[4])).toBe('Treino de quinta-feira');
  });

  it('treats empty daysOfWeek as scheduled for every day', () => {
    const everyDay = { daysOfWeek: [] };
    for (let d = 0; d <= 6; d += 1) {
      expect(isWorkoutScheduledForDay(everyDay, d)).toBe(true);
    }
    expect(formatDaysOfWeek([])).toBe('Todos os dias');

    const split = { daysOfWeek: [1, 3, 5] };
    expect(isWorkoutScheduledForDay(split, 1)).toBe(true);
    expect(isWorkoutScheduledForDay(split, 2)).toBe(false);
    expect(formatDaysOfWeek([5, 1, 3])).toBe('Seg, Qua, Sex');
  });
});
