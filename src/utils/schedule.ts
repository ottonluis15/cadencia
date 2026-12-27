import type { Workout } from '../db/schema';

export interface WeekDayInfo {
  date: Date;
  dateKey: string;
  dayOfWeek: number;
  dayNumber: number;
  shortLabel: string;
  fullLabel: string;
  isToday: boolean;
}

export const DAY_SHORT_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const DAY_FULL_LABELS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const;

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekDays(referenceDate: Date = new Date()): WeekDayInfo[] {
  const todayLocal = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const todayKey = getLocalDateKey(todayLocal);
  const sunday = new Date(
    todayLocal.getFullYear(),
    todayLocal.getMonth(),
    todayLocal.getDate() - todayLocal.getDay(),
  );

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      sunday.getFullYear(),
      sunday.getMonth(),
      sunday.getDate() + index,
    );
    const dateKey = getLocalDateKey(date);
    return {
      date,
      dateKey,
      dayOfWeek: index,
      dayNumber: date.getDate(),
      shortLabel: DAY_SHORT_LABELS[index],
      fullLabel: DAY_FULL_LABELS[index],
      isToday: dateKey === todayKey,
    };
  });
}

export function isWorkoutScheduledForDay(
  workout: Pick<Workout, 'daysOfWeek'>,
  dayOfWeek: number,
): boolean {
  if (workout.daysOfWeek.length === 0) return true;
  return workout.daysOfWeek.includes(dayOfWeek);
}

export function getDayWorkoutHeading(selectedDay: WeekDayInfo): string {
  if (selectedDay.isToday) return 'Treino de hoje';
  return `Treino de ${selectedDay.fullLabel}`;
}

export function formatDaysOfWeek(days: number[]): string {
  if (days.length === 0) return 'Todos os dias';
  const uniqueSorted = Array.from(new Set(days)).sort((a, b) => a - b);
  return uniqueSorted.map((d) => DAY_SHORT_LABELS[d]).join(', ');
}
