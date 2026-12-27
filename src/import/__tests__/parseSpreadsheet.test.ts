import { describe, expect, it } from 'vitest';
import { inferMeasurementType, parseExerciseWorkbook } from '../parseSpreadsheet';
import { buildSyntheticWorkbookBuffer } from './fixtures';

describe('parseExerciseWorkbook', () => {
  it('detects header dynamically on row 11 col B, extracts hyperlinks, trims values, and preserves duplicates', () => {
    const buffer = buildSyntheticWorkbookBuffer();
    const result = parseExerciseWorkbook(buffer);

    expect(result.headerRow).toBe(11);
    expect(result.exercises).toHaveLength(8);
    expect(result.errors).toHaveLength(0);

    const twist = result.exercises[0];
    expect(twist.name).toBe('Rotação russa na bola suíça');
    expect(twist.originalName).toBe('Stability Ball Russian Twist');
    expect(twist.muscleGroup).toBe('Abdômen');
    expect(twist.equipment).toBe('Bola suíça');
    expect(twist.difficulty).toBe('Intermediário');
    expect(twist.bodyRegion).toBe('Core');
    expect(twist.demoVideoUrl).toBe('https://www.youtube.com/watch?v=5jDEulwWs04');
    expect(twist.explanationVideoUrl).toBe('https://www.youtube.com/watch?v=Sa4ZWmnSC5o');
    expect(twist.measurementType).toBe('reps');

    // Duplicate names produce distinct stable IDs
    const dup1 = result.exercises[3];
    const dup2 = result.exercises[4];
    expect(dup1.originalName).toBe('Double Kettlebell Overhead Press');
    expect(dup2.originalName).toBe('Double Kettlebell Overhead Press');
    expect(dup1.id).toBe('imp:double kettlebell overhead press:1');
    expect(dup2.id).toBe('imp:double kettlebell overhead press:2');

    // Untranslatable name kept in English; unknown fields kept and reported; invalid host stripped
    const mystic = result.exercises[5];
    expect(mystic.name).toBe('Mystic Dragon Flamingo Hop');
    expect(mystic.demoVideoUrl).toBeUndefined();
    expect(mystic.muscleGroup).toBe('Trapézio'); // trimmed from "Trapezius "
    expect(result.unknownValues.difficulty).toEqual(['Mythic Tier']);
    expect(result.unknownValues.equipment).toEqual(['Quantum Ring']);
    expect(result.unknownValues.bodyRegion).toEqual(['Space Body']);

    // Time-based inference
    expect(result.exercises[1].measurementType).toBe('time');
    expect(result.exercises[2].measurementType).toBe('time');
    expect(result.exercises[6].measurementType).toBe('time');
    expect(result.exercises[7].measurementType).toBe('time');
  });

  it('finds header dynamically regardless of row or column offset', () => {
    const buffer = buildSyntheticWorkbookBuffer({
      headerRowZeroBased: 3,
      headerColZeroBased: 0,
    });
    const result = parseExerciseWorkbook(buffer);
    expect(result.headerRow).toBe(4);
    expect(result.exercises).toHaveLength(8);
  });

  it('rejects workbook without Exercises tab', () => {
    const buffer = buildSyntheticWorkbookBuffer({ includeExercisesSheet: false });
    expect(() => parseExerciseWorkbook(buffer)).toThrow(/Exercises/i);
  });

  it('infers measurement type strictly by suffix', () => {
    expect(inferMeasurementType('Side Plank')).toBe('time');
    expect(inferMeasurementType('Kettlebell Hold')).toBe('time');
    expect(inferMeasurementType('Farmer Carry')).toBe('time');
    expect(inferMeasurementType('Bodyweight Wall Sit')).toBe('time');
    expect(inferMeasurementType('Dead Hang')).toBe('time');
    expect(inferMeasurementType('Back Squat')).toBe('reps');
  });
});
