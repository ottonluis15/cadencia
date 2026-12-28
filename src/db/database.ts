import Dexie, { type Table } from 'dexie';
import type {
  ActiveSession,
  Exercise,
  HiddenCategories,
  UserProfile,
  Workout,
  WorkoutHistoryEntry,
} from './schema';

export class CadenciaDatabase extends Dexie {
  exercises!: Table<Exercise, string>;
  workouts!: Table<Workout, string>;
  workoutHistory!: Table<WorkoutHistoryEntry, string>;
  activeSession!: Table<ActiveSession, string>;
  profile!: Table<UserProfile, string>;

  constructor(name = 'cadencia-db') {
    super(name);
    this.version(1).stores({
      exercises:
        '&id, name, originalName, muscleGroup, equipment, difficulty, measurementType, bodyRegion, source, updatedAt',
      workouts: '&id, name, updatedAt',
      workoutHistory: '&id, completedAt, workoutId',
      activeSession: '&id',
      profile: '&id',
    });
  }
}

export const db = new CadenciaDatabase();

export const EMPTY_HIDDEN_CATEGORIES: HiddenCategories = {
  equipment: [],
  muscleGroup: [],
  difficulty: [],
  bodyRegion: [],
};

export function normalizeHiddenCategories(
  raw?: Partial<HiddenCategories>,
): HiddenCategories {
  const dedupe = (list: unknown): string[] => {
    if (!Array.isArray(list)) return [];
    return Array.from(
      new Set(list.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)),
    );
  };
  return {
    equipment: dedupe(raw?.equipment),
    muscleGroup: dedupe(raw?.muscleGroup),
    difficulty: dedupe(raw?.difficulty),
    bodyRegion: dedupe(raw?.bodyRegion),
  };
}

export const DEFAULT_PROFILE: UserProfile = {
  id: 'user',
  displayName: '',
  theme: 'system',
  hiddenCategories: EMPTY_HIDDEN_CATEGORIES,
};

export async function ensureDefaultProfile(
  database: CadenciaDatabase = db,
): Promise<UserProfile> {
  const existing = await database.profile.get('user');
  if (existing) return existing;
  await database.profile.put(DEFAULT_PROFILE);
  return DEFAULT_PROFILE;
}

export async function countWorkoutsUsingExercise(
  exerciseId: string,
  database: CadenciaDatabase = db,
): Promise<number> {
  const workouts = await database.workouts.toArray();
  return workouts.filter((workout) =>
    workout.items.some((item) => item.exerciseId === exerciseId),
  ).length;
}

export async function deleteExerciseCascade(
  exerciseId: string,
  database: CadenciaDatabase = db,
): Promise<void> {
  await database.transaction('rw', [database.exercises, database.workouts], async () => {
    await database.exercises.delete(exerciseId);
    const workouts = await database.workouts.toArray();
    const now = Date.now();
    for (const workout of workouts) {
      const nextItems = workout.items.filter((item) => item.exerciseId !== exerciseId);
      if (nextItems.length !== workout.items.length) {
        await database.workouts.put({
          ...workout,
          items: nextItems,
          updatedAt: now,
        });
      }
    }
  });
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}:${crypto.randomUUID()}`;
  }
  return `${prefix}:${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
