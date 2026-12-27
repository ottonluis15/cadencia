import { describe, expect, it } from 'vitest';
import { translateExerciseName } from '../translateExerciseName';

describe('translateExerciseName', () => {
  it('translates required example naturally into Portuguese', () => {
    expect(translateExerciseName('Stability Ball Russian Twist')).toEqual({
      name: 'Rotação russa na bola suíça',
      translated: true,
    });
  });

  it('translates common strength exercises cleanly', () => {
    expect(translateExerciseName('Barbell Back Squat').translated).toBe(true);
    expect(translateExerciseName('Barbell Back Squat').name).toContain('Agachamento');
    expect(translateExerciseName('Dumbbell Bench Press').name).toBe(
      'Supino reto com halter',
    );
    expect(translateExerciseName('Bodyweight Push Up').name).toBe(
      'Flexão de braços com peso corporal',
    );
    expect(translateExerciseName('Kettlebell Goblet Squat').name).toContain(
      'com kettlebell',
    );
  });

  it('keeps unknown names in English instead of producing broken phrases', () => {
    const res = translateExerciseName('Barbell Xylophone Flaming Bounce');
    expect(res.translated).toBe(false);
    expect(res.name).toBe('Barbell Xylophone Flaming Bounce');
  });
});
