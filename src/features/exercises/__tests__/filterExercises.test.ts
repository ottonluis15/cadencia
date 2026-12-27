import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../../db/schema';
import { EMPTY_EXERCISE_FILTERS, filterExercises } from '../filterExercises';

const SAMPLE: Exercise[] = [
  {
    id: '1',
    name: 'Rotação russa na bola suíça',
    originalName: 'Stability Ball Russian Twist',
    measurementType: 'reps',
    muscleGroup: 'Abdômen',
    equipment: 'Bola suíça',
    difficulty: 'Intermediário',
    bodyRegion: 'Core',
    source: 'imported',
    userEdited: false,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: '2',
    name: 'Prancha lateral com peso corporal',
    originalName: 'Bodyweight Side Plank',
    measurementType: 'time',
    muscleGroup: 'Abdômen',
    equipment: 'Peso corporal',
    difficulty: 'Iniciante',
    bodyRegion: 'Core',
    source: 'imported',
    userEdited: false,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: '3',
    name: 'Agachamento com barra',
    originalName: 'Barbell Squat',
    measurementType: 'reps',
    muscleGroup: 'Quadríceps',
    equipment: 'Barra',
    difficulty: 'Intermediário',
    bodyRegion: 'Membros inferiores',
    source: 'user',
    userEdited: true,
    createdAt: 1,
    updatedAt: 1,
  },
];

describe('filterExercises', () => {
  it('searches ignoring case and accents in both PT and original names', () => {
    expect(
      filterExercises(SAMPLE, { ...EMPTY_EXERCISE_FILTERS, query: 'rotacao russa' }),
    ).toHaveLength(1);
    expect(
      filterExercises(SAMPLE, { ...EMPTY_EXERCISE_FILTERS, query: 'russian twist' }),
    ).toHaveLength(1);
    expect(
      filterExercises(SAMPLE, { ...EMPTY_EXERCISE_FILTERS, query: 'quad' }),
    ).toHaveLength(0);
  });

  it('combines all active filters with logical AND', () => {
    const result = filterExercises(SAMPLE, {
      ...EMPTY_EXERCISE_FILTERS,
      muscleGroup: 'Abdômen',
      measurementType: 'time',
      bodyRegion: 'Core',
      difficulty: 'Iniciante',
      equipment: 'Peso corporal',
    });
    expect(result.map((e) => e.id)).toEqual(['2']);
  });
});
