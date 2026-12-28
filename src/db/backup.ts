import {
  db,
  EMPTY_HIDDEN_CATEGORIES,
  normalizeHiddenCategories,
  type CadenciaDatabase,
} from './database';
import type {
  CadenciaBackup,
  CategoryGroupKey,
  Exercise,
  HiddenCategories,
  ThemePreference,
  UserProfile,
  Workout,
  WorkoutHistoryEntry,
} from './schema';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupSummary {
  displayName: string;
  theme: ThemePreference;
  exerciseCount: number;
  workoutCount: number;
  historyCount: number;
  exportedAt: string;
}

export type BackupValidationResult =
  | { ok: true; data: CadenciaBackup; summary: BackupSummary }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidTheme(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

const CATEGORY_KEYS: CategoryGroupKey[] = [
  'equipment',
  'muscleGroup',
  'difficulty',
  'bodyRegion',
];

function isValidHiddenCategories(value: unknown): value is Partial<HiddenCategories> {
  if (!isRecord(value)) return false;
  return CATEGORY_KEYS.every((key) => {
    const entry = value[key];
    if (entry === undefined) return true;
    return Array.isArray(entry) && entry.every((item) => typeof item === 'string');
  });
}

function isValidExercise(value: unknown): value is Exercise {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    (value.measurementType === 'reps' || value.measurementType === 'time') &&
    typeof value.muscleGroup === 'string' &&
    typeof value.equipment === 'string' &&
    (value.source === 'user' || value.source === 'imported') &&
    typeof value.userEdited === 'boolean' &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number'
  );
}

function isValidWorkoutItem(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.itemId === 'string' &&
    typeof value.exerciseId === 'string' &&
    typeof value.sets === 'number' &&
    Number.isFinite(value.sets) &&
    value.sets >= 1 &&
    typeof value.restSec === 'number' &&
    Number.isFinite(value.restSec) &&
    value.restSec >= 0
  );
}

function isValidWorkout(value: unknown): value is Workout {
  if (!isRecord(value)) return false;
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !Array.isArray(value.daysOfWeek) ||
    !Array.isArray(value.items) ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number'
  ) {
    return false;
  }
  const daysValid = value.daysOfWeek.every(
    (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6,
  );
  return daysValid && value.items.every(isValidWorkoutItem);
}

function isValidHistoryEntry(value: unknown): value is WorkoutHistoryEntry {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.workoutName === 'string' &&
    typeof value.completedAt === 'number' &&
    typeof value.durationSec === 'number' &&
    typeof value.totalSetsCompleted === 'number' &&
    Array.isArray(value.exercises)
  );
}

export async function exportBackupData(
  database: CadenciaDatabase = db,
): Promise<CadenciaBackup> {
  const [profile, exercises, workouts, workoutHistory] = await Promise.all([
    database.profile.get('user'),
    database.exercises.toArray(),
    database.workouts.toArray(),
    database.workoutHistory.toArray(),
  ]);

  const safeProfile: UserProfile = {
    id: 'user',
    displayName: profile?.displayName ?? '',
    theme: profile?.theme ?? 'system',
    hiddenCategories: normalizeHiddenCategories(profile?.hiddenCategories),
  };

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: safeProfile,
    exercises,
    workouts,
    workoutHistory,
  };
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'O arquivo não contém um objeto JSON válido.' };
  }

  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versão de backup incompatível (esperada ${BACKUP_SCHEMA_VERSION}).`,
    };
  }

  if (!isRecord(raw.profile)) {
    return { ok: false, error: 'Dados do perfil ausentes ou inválidos.' };
  }

  if (typeof raw.profile.displayName !== 'string' || !isValidTheme(raw.profile.theme)) {
    return { ok: false, error: 'Nome ou preferência de tema inválidos no perfil.' };
  }

  let hiddenCategories: HiddenCategories = EMPTY_HIDDEN_CATEGORIES;
  if (raw.profile.hiddenCategories !== undefined) {
    if (!isValidHiddenCategories(raw.profile.hiddenCategories)) {
      return {
        ok: false,
        error: 'As categorias ocultas do perfil são inválidas.',
      };
    }
    hiddenCategories = normalizeHiddenCategories(raw.profile.hiddenCategories);
  }

  if (!Array.isArray(raw.exercises) || !raw.exercises.every(isValidExercise)) {
    return { ok: false, error: 'A lista de exercícios do backup é inválida.' };
  }

  if (!Array.isArray(raw.workouts) || !raw.workouts.every(isValidWorkout)) {
    return { ok: false, error: 'A lista de treinos do backup é inválida.' };
  }

  if (!Array.isArray(raw.workoutHistory) || !raw.workoutHistory.every(isValidHistoryEntry)) {
    return { ok: false, error: 'O histórico de treinos do backup é inválido.' };
  }

  const exportedAt =
    typeof raw.exportedAt === 'string' && raw.exportedAt.length > 0
      ? raw.exportedAt
      : new Date().toISOString();

  const data: CadenciaBackup = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    profile: {
      id: 'user',
      displayName: raw.profile.displayName,
      theme: raw.profile.theme,
      hiddenCategories,
    },
    exercises: raw.exercises,
    workouts: raw.workouts,
    workoutHistory: raw.workoutHistory,
  };

  return {
    ok: true,
    data,
    summary: {
      displayName: data.profile.displayName,
      theme: data.profile.theme,
      exerciseCount: data.exercises.length,
      workoutCount: data.workouts.length,
      historyCount: data.workoutHistory.length,
      exportedAt,
    },
  };
}

export async function importBackupData(
  backup: CadenciaBackup,
  database: CadenciaDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.profile,
      database.exercises,
      database.workouts,
      database.workoutHistory,
      database.activeSession,
    ],
    async () => {
      await database.profile.clear();
      await database.exercises.clear();
      await database.workouts.clear();
      await database.workoutHistory.clear();
      await database.activeSession.clear();

      await database.profile.put({
        id: 'user',
        displayName: backup.profile.displayName,
        theme: backup.profile.theme,
        hiddenCategories: normalizeHiddenCategories(backup.profile.hiddenCategories),
      });

      if (backup.exercises.length > 0) {
        await database.exercises.bulkPut(backup.exercises);
      }
      if (backup.workouts.length > 0) {
        await database.workouts.bulkPut(backup.workouts);
      }
      if (backup.workoutHistory.length > 0) {
        await database.workoutHistory.bulkPut(backup.workoutHistory);
      }
    },
  );
}
