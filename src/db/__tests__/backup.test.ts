import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_SCHEMA_VERSION,
  exportBackupData,
  importBackupData,
  validateBackupPayload,
} from '../backup';
import { CadenciaDatabase } from '../database';
import { mergeImportedExercises } from '../../import/importExercises';
import { parseExerciseWorkbook } from '../../import/parseSpreadsheet';
import { buildSyntheticWorkbookBuffer } from '../../import/__tests__/fixtures';

describe('backup and non-destructive reimport', () => {
  let testDb: CadenciaDatabase;

  beforeEach(async () => {
    testDb = new CadenciaDatabase(`cadencia-test-${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('exports, validates, and atomically restores a backup', async () => {
    await testDb.profile.put({
      id: 'user',
      displayName: 'Ana',
      theme: 'dark',
      hiddenCategories: {
        equipment: ['Argolas'],
        muscleGroup: [],
        difficulty: [],
        bodyRegion: [],
      },
    });
    await testDb.exercises.put({
      id: 'usr:1',
      name: 'Agachamento livre',
      measurementType: 'reps',
      muscleGroup: 'Quadríceps',
      equipment: 'Barra',
      source: 'user',
      userEdited: true,
      createdAt: 100,
      updatedAt: 100,
    });
    await testDb.workouts.put({
      id: 'wrk:1',
      name: 'Treino A',
      daysOfWeek: [1, 3],
      items: [{ itemId: 'itm:1', exerciseId: 'usr:1', sets: 3, reps: 10, restSec: 60 }],
      createdAt: 100,
      updatedAt: 100,
    });
    await testDb.workoutHistory.put({
      id: 'hst:1',
      workoutId: 'wrk:1',
      workoutName: 'Treino A',
      startedAt: 100,
      completedAt: 2000,
      durationSec: 1200,
      totalSetsCompleted: 3,
      exercises: [],
    });

    const exported = await exportBackupData(testDb);
    expect(exported.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);

    const validated = validateBackupPayload(exported);
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    await testDb.exercises.clear();
    await testDb.profile.put({ id: 'user', displayName: 'Outro', theme: 'light' });

    await importBackupData(validated.data, testDb);
    const restoredProfile = await testDb.profile.get('user');
    expect(restoredProfile?.displayName).toBe('Ana');
    expect(restoredProfile?.hiddenCategories?.equipment).toEqual(['Argolas']);
    expect(await testDb.exercises.count()).toBe(1);
    expect(await testDb.workouts.count()).toBe(1);
    expect(await testDb.workoutHistory.count()).toBe(1);
  });

  it('keeps backwards compatibility with v1 backups without hiddenCategories and rejects malformed ones', () => {
    const validLegacy = validateBackupPayload({
      schemaVersion: 1,
      profile: { displayName: 'Ana', theme: 'light' },
      exercises: [],
      workouts: [],
      workoutHistory: [],
    });
    expect(validLegacy.ok).toBe(true);
    if (validLegacy.ok) {
      expect(validLegacy.data.profile.hiddenCategories).toEqual({
        equipment: [],
        muscleGroup: [],
        difficulty: [],
        bodyRegion: [],
      });
    }

    const malformed = validateBackupPayload({
      schemaVersion: 1,
      profile: {
        displayName: 'Ana',
        theme: 'light',
        hiddenCategories: { equipment: 'Argolas' },
      },
      exercises: [],
      workouts: [],
      workoutHistory: [],
    });
    expect(malformed.ok).toBe(false);
  });

  it('rejects invalid backup payloads without altering existing data', () => {
    expect(validateBackupPayload(null).ok).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 99 }).ok).toBe(false);
    expect(
      validateBackupPayload({
        schemaVersion: 1,
        profile: { displayName: 'Ana', theme: 'invalid' },
        exercises: [],
        workouts: [],
        workoutHistory: [],
      }).ok,
    ).toBe(false);
  });

  it('re-importing spreadsheet never duplicates or overwrites user edits or custom exercises', async () => {
    await testDb.exercises.put({
      id: 'usr:custom',
      name: 'Meu exercício',
      measurementType: 'reps',
      muscleGroup: 'Peito',
      equipment: 'Halter',
      source: 'user',
      userEdited: true,
      createdAt: 1,
      updatedAt: 1,
    });

    const parsed = parseExerciseWorkbook(buildSyntheticWorkbookBuffer());
    const first = await mergeImportedExercises(parsed, testDb);
    expect(first.added).toBe(8);
    expect(await testDb.exercises.count()).toBe(9);

    // Edit one imported exercise
    const editedId = parsed.exercises[0].id;
    const orig = await testDb.exercises.get(editedId);
    await testDb.exercises.put({
      ...orig!,
      name: 'Nome editado pelo usuário',
      userEdited: true,
      updatedAt: Date.now() + 5000,
    });

    const second = await mergeImportedExercises(parsed, testDb);
    expect(second.added).toBe(0);
    expect(second.updated).toBe(0);
    expect(second.skipped).toBe(8);
    expect((await testDb.exercises.get(editedId))?.name).toBe(
      'Nome editado pelo usuário',
    );
    expect(await testDb.exercises.get('usr:custom')).toBeDefined();
  });
});
