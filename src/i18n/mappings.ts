export const DIFFICULTY_MAP: Record<string, string> = {
  Beginner: 'Iniciante',
  Novice: 'Básico',
  Intermediate: 'Intermediário',
  Advanced: 'Avançado',
  Expert: 'Especialista',
  Master: 'Mestre',
  'Grand Master': 'Grão-mestre',
  Legendary: 'Lendário',
};

export const MUSCLE_GROUP_MAP: Record<string, string> = {
  Abdominals: 'Abdômen',
  Abductors: 'Abdutores',
  Adductors: 'Adutores',
  Back: 'Costas',
  Biceps: 'Bíceps',
  Calves: 'Panturrilhas',
  Chest: 'Peito',
  Forearms: 'Antebraços',
  Glutes: 'Glúteos',
  Hamstrings: 'Posteriores de coxa',
  'Hip Flexors': 'Flexores do quadril',
  Quadriceps: 'Quadríceps',
  Shins: 'Canelas',
  Shoulders: 'Ombros',
  Trapezius: 'Trapézio',
  Triceps: 'Tríceps',
};

export const EQUIPMENT_MAP: Record<string, string> = {
  'Ab Wheel': 'Roda abdominal',
  Barbell: 'Barra',
  'Battle Ropes': 'Corda naval',
  Bodyweight: 'Peso corporal',
  'Bulgarian Bag': 'Saco búlgaro',
  Cable: 'Polia (cabo)',
  'Climbing Rope': 'Corda de escalada',
  Clubbell: 'Clava (clubbell)',
  Dumbbell: 'Halter',
  'EZ Bar': 'Barra W',
  'Gymnastic Rings': 'Argolas',
  'Heavy Sandbag': 'Saco de areia pesado',
  'Indian Club': 'Clava indiana',
  Kettlebell: 'Kettlebell',
  Landmine: 'Landmine',
  Macebell: 'Maça (macebell)',
  'Medicine Ball': 'Medicine ball',
  Miniband: 'Miniband',
  'Parallette Bars': 'Paralelas baixas',
  'Pull Up Bar': 'Barra fixa',
  'Resistance Band': 'Elástico',
  Sandbag: 'Saco de areia',
  'Slam Ball': 'Slam ball',
  Sled: 'Trenó',
  Sliders: 'Discos deslizantes',
  'Stability Ball': 'Bola suíça',
  Superband: 'Superband',
  'Suspension Trainer': 'Fita de suspensão',
  Tire: 'Pneu',
  'Trap Bar': 'Barra hexagonal',
  'Wall Ball': 'Wall ball',
  'Weight Plate': 'Anilha',
};

export const BODY_REGION_MAP: Record<string, string> = {
  Core: 'Core',
  'Full Body': 'Corpo inteiro',
  'Lower Body': 'Membros inferiores',
  'Upper Body': 'Membros superiores',
};

export const DIFFICULTY_OPTIONS = Object.values(DIFFICULTY_MAP);
export const MUSCLE_GROUP_OPTIONS = Object.values(MUSCLE_GROUP_MAP).sort((a, b) =>
  a.localeCompare(b, 'pt-BR'),
);
export const EQUIPMENT_OPTIONS = Object.values(EQUIPMENT_MAP).sort((a, b) =>
  a.localeCompare(b, 'pt-BR'),
);
export const BODY_REGION_OPTIONS = Object.values(BODY_REGION_MAP);

export function translateFieldValue(
  map: Record<string, string>,
  rawValue: string,
): { value: string; isUnknown: boolean } {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { value: '', isUnknown: false };
  }
  const direct = map[trimmed];
  if (direct) {
    return { value: direct, isUnknown: false };
  }
  const lower = trimmed.toLowerCase();
  const matchedKey = Object.keys(map).find((k) => k.toLowerCase() === lower);
  if (matchedKey) {
    return { value: map[matchedKey], isUnknown: false };
  }
  return { value: trimmed, isUnknown: true };
}
