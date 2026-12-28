export type MeasurementType = 'reps' | 'time';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Exercise {
  id: string;
  name: string;
  originalName?: string;
  measurementType: MeasurementType;
  muscleGroup: string;
  equipment: string;
  difficulty?: string;
  bodyRegion?: string;
  notes?: string;
  demoVideoUrl?: string;
  explanationVideoUrl?: string;
  source: 'user' | 'imported';
  userEdited: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkoutExerciseItem {
  itemId: string;
  exerciseId: string;
  sets: number;
  reps?: number;
  durationSec?: number;
  weightKg?: number | null;
  restSec: number;
}

export interface Workout {
  id: string;
  name: string;
  daysOfWeek: number[];
  items: WorkoutExerciseItem[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryExerciseSnapshot {
  exerciseId: string;
  name: string;
  equipment: string;
  muscleGroup: string;
  measurementType: MeasurementType;
  setsCompleted: number;
  targetSets: number;
  reps?: number;
  durationSec?: number;
  weightKg?: number | null;
  restSec: number;
}

export interface WorkoutHistoryEntry {
  id: string;
  workoutId: string;
  workoutName: string;
  startedAt: number;
  completedAt: number;
  durationSec: number;
  totalSetsCompleted: number;
  exercises: HistoryExerciseSnapshot[];
}

export interface SessionExerciseSnapshot {
  itemId: string;
  exerciseId: string;
  name: string;
  originalName?: string;
  equipment: string;
  muscleGroup: string;
  difficulty?: string;
  bodyRegion?: string;
  notes?: string;
  demoVideoUrl?: string;
  explanationVideoUrl?: string;
  measurementType: MeasurementType;
  sets: number;
  reps?: number;
  durationSec?: number;
  weightKg?: number | null;
  restSec: number;
  completedSets: number;
}

export type ExecutionPhase = 'working' | 'resting' | 'completed';

export interface ActiveSession {
  id: 'current';
  workoutId: string;
  workoutName: string;
  startedAtMs: number;
  phase: ExecutionPhase;
  currentExerciseIndex: number;
  currentSetIndex: number;
  exercises: SessionExerciseSnapshot[];
  restTotalSec: number;
  restEndTimestampMs: number | null;
  restPausedRemainingMs: number | null;
  workTotalSec: number;
  workEndTimestampMs: number | null;
  workPausedRemainingMs: number | null;
  updatedAt: number;
}

export type CategoryGroupKey = 'equipment' | 'muscleGroup' | 'difficulty' | 'bodyRegion';

export interface HiddenCategories {
  equipment: string[];
  muscleGroup: string[];
  difficulty: string[];
  bodyRegion: string[];
}

export interface UserProfile {
  id: 'user';
  displayName: string;
  theme: ThemePreference;
  hiddenCategories?: HiddenCategories;
}

export interface CadenciaBackup {
  schemaVersion: number;
  exportedAt: string;
  profile: UserProfile;
  exercises: Exercise[];
  workouts: Workout[];
  workoutHistory: WorkoutHistoryEntry[];
}
