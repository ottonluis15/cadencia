import * as XLSX from 'xlsx';
import type { Exercise, MeasurementType } from '../db/schema';
import {
  BODY_REGION_MAP,
  DIFFICULTY_MAP,
  EQUIPMENT_MAP,
  MUSCLE_GROUP_MAP,
  translateFieldValue,
} from '../i18n/mappings';
import { normalizeText } from '../utils/normalize';
import { parseYouTubeUrl } from '../utils/youtube';
import { translateExerciseName } from './translateExerciseName';

export const EXPECTED_COLUMNS = [
  'Exercise',
  'Short YouTube Demonstration',
  'In-Depth YouTube Explanation',
  'Difficulty Level',
  'Target Muscle Group',
  'Primary Equipment',
  'Body Region',
] as const;

type ColumnKey = (typeof EXPECTED_COLUMNS)[number];

export interface ImportProgress {
  phase: 'reading' | 'parsing' | 'saving';
  current: number;
  total: number;
  message: string;
}

export interface UnknownValuesSummary {
  difficulty: string[];
  muscleGroup: string[];
  equipment: string[];
  bodyRegion: string[];
}

export interface ParsedImportResult {
  exercises: Exercise[];
  errors: string[];
  translatedNames: number;
  untranslatedNames: number;
  withDemoVideo: number;
  withExplanationVideo: number;
  unknownValues: UnknownValuesSummary;
  headerRow: number;
}

const TIME_BASED_SUFFIX = /\b(plank|hold|carry|wall sit|dead hang)$/i;

export function inferMeasurementType(originalName: string): MeasurementType {
  return TIME_BASED_SUFFIX.test(originalName.trim()) ? 'time' : 'reps';
}

function getCellText(cell: XLSX.CellObject | undefined): string {
  if (!cell || cell.v === undefined || cell.v === null) return '';
  return String(cell.v).trim();
}

function getCellHyperlink(cell: XLSX.CellObject | undefined): string | undefined {
  if (!cell) return undefined;
  const target = cell.l?.Target;
  if (typeof target === 'string' && target.trim().length > 0) {
    return target.trim();
  }
  const text = getCellText(cell);
  if (text.startsWith('http://') || text.startsWith('https://')) {
    return text;
  }
  return undefined;
}

function findHeaderRowAndColumns(sheet: XLSX.WorkSheet): {
  headerRow: number;
  colMap: Partial<Record<ColumnKey, number>>;
} {
  const ref = sheet['!ref'];
  if (!ref) {
    throw new Error('A aba "Exercises" está vazia.');
  }

  const range = XLSX.utils.decode_range(ref);
  let headerRow = -1;

  for (let r = range.s.r; r <= range.e.r; r += 1) {
    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (getCellText(sheet[addr]) === 'Exercise') {
        headerRow = r;
        break;
      }
    }
    if (headerRow !== -1) break;
  }

  if (headerRow === -1) {
    throw new Error(
      'Cabeçalho "Exercise" não encontrado na aba "Exercises". Verifique se o arquivo é a planilha esperada.',
    );
  }

  const colMap: Partial<Record<ColumnKey, number>> = {};
  for (let c = range.s.c; c <= range.e.c; c += 1) {
    const addr = XLSX.utils.encode_cell({ r: headerRow, c });
    const header = getCellText(sheet[addr]);
    if ((EXPECTED_COLUMNS as readonly string[]).includes(header)) {
      colMap[header as ColumnKey] = c;
    }
  }

  const requiredCols: ColumnKey[] = ['Exercise', 'Target Muscle Group', 'Primary Equipment'];
  const missing = requiredCols.filter((col) => colMap[col] === undefined);
  if (missing.length > 0) {
    throw new Error(`Colunas obrigatórias ausentes na planilha: ${missing.join(', ')}.`);
  }

  return { headerRow, colMap };
}

export function parseExerciseWorkbook(
  data: ArrayBuffer,
  onProgress?: (progress: ImportProgress) => void,
): ParsedImportResult {
  onProgress?.({
    phase: 'reading',
    current: 0,
    total: 1,
    message: 'Lendo arquivo da planilha...',
  });

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(data, { type: 'array' });
  } catch {
    throw new Error('Não foi possível abrir o arquivo. Envie uma planilha .xlsx válida.');
  }

  const exercisesSheetName = workbook.SheetNames.find(
    (name) => name.trim().toLowerCase() === 'exercises',
  );
  if (!exercisesSheetName) {
    throw new Error(
      'Aba "Exercises" não encontrada. Verifique se o arquivo está no formato correto.',
    );
  }

  const sheet = workbook.Sheets[exercisesSheetName];
  const { headerRow, colMap } = findHeaderRowAndColumns(sheet);
  const range = XLSX.utils.decode_range(sheet['!ref']!);
  const totalDataRows = Math.max(0, range.e.r - headerRow);

  const exercises: Exercise[] = [];
  const errors: string[] = [];
  const occurrenceByKey = new Map<string, number>();

  const unknownDifficulty = new Set<string>();
  const unknownMuscle = new Set<string>();
  const unknownEquipment = new Set<string>();
  const unknownRegion = new Set<string>();

  let translatedNames = 0;
  let untranslatedNames = 0;
  let withDemoVideo = 0;
  let withExplanationVideo = 0;
  const now = Date.now();

  for (let r = headerRow + 1; r <= range.e.r; r += 1) {
    const rawName = getCellText(sheet[XLSX.utils.encode_cell({ r, c: colMap.Exercise! })]);
    if (!rawName) continue;

    try {
      const normalized = normalizeText(rawName);
      const occurrence = (occurrenceByKey.get(normalized) ?? 0) + 1;
      occurrenceByKey.set(normalized, occurrence);
      const id = `imp:${normalized}:${occurrence}`;

      const rawDifficulty =
        colMap['Difficulty Level'] !== undefined
          ? getCellText(sheet[XLSX.utils.encode_cell({ r, c: colMap['Difficulty Level'] })])
          : '';
      const rawMuscle = getCellText(
        sheet[XLSX.utils.encode_cell({ r, c: colMap['Target Muscle Group']! })],
      );
      const rawEquipment = getCellText(
        sheet[XLSX.utils.encode_cell({ r, c: colMap['Primary Equipment']! })],
      );
      const rawRegion =
        colMap['Body Region'] !== undefined
          ? getCellText(sheet[XLSX.utils.encode_cell({ r, c: colMap['Body Region'] })])
          : '';

      const difficultyRes = translateFieldValue(DIFFICULTY_MAP, rawDifficulty);
      const muscleRes = translateFieldValue(MUSCLE_GROUP_MAP, rawMuscle);
      const equipmentRes = translateFieldValue(EQUIPMENT_MAP, rawEquipment);
      const regionRes = translateFieldValue(BODY_REGION_MAP, rawRegion);

      if (difficultyRes.isUnknown) unknownDifficulty.add(rawDifficulty);
      if (muscleRes.isUnknown) unknownMuscle.add(rawMuscle);
      if (equipmentRes.isUnknown) unknownEquipment.add(rawEquipment);
      if (regionRes.isUnknown) unknownRegion.add(rawRegion);

      const rawDemoHref =
        colMap['Short YouTube Demonstration'] !== undefined
          ? getCellHyperlink(
              sheet[XLSX.utils.encode_cell({ r, c: colMap['Short YouTube Demonstration'] })],
            )
          : undefined;
      const rawExplanationHref =
        colMap['In-Depth YouTube Explanation'] !== undefined
          ? getCellHyperlink(
              sheet[XLSX.utils.encode_cell({ r, c: colMap['In-Depth YouTube Explanation'] })],
            )
          : undefined;

      let demoVideoUrl: string | undefined;
      if (rawDemoHref) {
        const parsed = parseYouTubeUrl(rawDemoHref);
        if (parsed.valid && parsed.canonicalUrl) {
          demoVideoUrl = parsed.canonicalUrl;
          withDemoVideo += 1;
        }
      }

      let explanationVideoUrl: string | undefined;
      if (rawExplanationHref) {
        const parsed = parseYouTubeUrl(rawExplanationHref);
        if (parsed.valid && parsed.canonicalUrl) {
          explanationVideoUrl = parsed.canonicalUrl;
          withExplanationVideo += 1;
        }
      }

      const nameRes = translateExerciseName(rawName);
      if (nameRes.translated) {
        translatedNames += 1;
      } else {
        untranslatedNames += 1;
      }

      exercises.push({
        id,
        name: nameRes.name,
        originalName: rawName,
        measurementType: inferMeasurementType(rawName),
        muscleGroup: muscleRes.value || 'Não informado',
        equipment: equipmentRes.value || 'Não informado',
        difficulty: difficultyRes.value || undefined,
        bodyRegion: regionRes.value || undefined,
        notes: undefined,
        demoVideoUrl,
        explanationVideoUrl,
        source: 'imported',
        userEdited: false,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      errors.push(
        `Linha ${r + 1}: ${error instanceof Error ? error.message : 'erro inesperado'}`,
      );
    }

    const processed = r - headerRow;
    if (processed % 250 === 0 || r === range.e.r) {
      onProgress?.({
        phase: 'parsing',
        current: processed,
        total: totalDataRows,
        message: `Processando exercícios (${processed} de ${totalDataRows})...`,
      });
    }
  }

  return {
    exercises,
    errors,
    translatedNames,
    untranslatedNames,
    withDemoVideo,
    withExplanationVideo,
    unknownValues: {
      difficulty: Array.from(unknownDifficulty).sort(),
      muscleGroup: Array.from(unknownMuscle).sort(),
      equipment: Array.from(unknownEquipment).sort(),
      bodyRegion: Array.from(unknownRegion).sort(),
    },
    headerRow: headerRow + 1,
  };
}
