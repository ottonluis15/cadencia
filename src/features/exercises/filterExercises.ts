import type { Exercise, MeasurementType } from '../../db/schema';
import { normalizeText } from '../../utils/normalize';

export interface ExerciseFilterState {
  query: string;
  muscleGroup: string;
  equipment: string;
  difficulty: string;
  measurementType: '' | MeasurementType;
  bodyRegion: string;
}

export const EMPTY_EXERCISE_FILTERS: ExerciseFilterState = {
  query: '',
  muscleGroup: '',
  equipment: '',
  difficulty: '',
  measurementType: '',
  bodyRegion: '',
};

export function hasActiveFilters(filters: ExerciseFilterState): boolean {
  return Boolean(
    filters.query.trim() ||
      filters.muscleGroup ||
      filters.equipment ||
      filters.difficulty ||
      filters.measurementType ||
      filters.bodyRegion,
  );
}

export function filterExercises(
  exercises: Exercise[],
  filters: ExerciseFilterState,
): Exercise[] {
  const normalizedQuery = normalizeText(filters.query);

  return exercises.filter((exercise) => {
    if (filters.muscleGroup && exercise.muscleGroup !== filters.muscleGroup) {
      return false;
    }
    if (filters.equipment && exercise.equipment !== filters.equipment) {
      return false;
    }
    if (filters.difficulty && (exercise.difficulty ?? '') !== filters.difficulty) {
      return false;
    }
    if (
      filters.measurementType &&
      exercise.measurementType !== filters.measurementType
    ) {
      return false;
    }
    if (filters.bodyRegion && (exercise.bodyRegion ?? '') !== filters.bodyRegion) {
      return false;
    }
    if (normalizedQuery) {
      const nameMatch = normalizeText(exercise.name).includes(normalizedQuery);
      const originalMatch = exercise.originalName
        ? normalizeText(exercise.originalName).includes(normalizedQuery)
        : false;
      if (!nameMatch && !originalMatch) {
        return false;
      }
    }
    return true;
  });
}

export function collectDistinctOptions(
  standardOptions: string[],
  values: (string | undefined)[],
): string[] {
  const set = new Set<string>(standardOptions);
  for (const val of values) {
    if (val && val.trim().length > 0) {
      set.add(val.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
