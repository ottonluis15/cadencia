import { db, type CadenciaDatabase } from '../db/database';
import type { Exercise } from '../db/schema';
import type { ImportWorkerResponse } from './import.worker';
import type {
  ImportProgress,
  ParsedImportResult,
  UnknownValuesSummary,
} from './parseSpreadsheet';

export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
  errors: string[];
  translatedNames: number;
  untranslatedNames: number;
  withDemoVideo: number;
  withExplanationVideo: number;
  unknownValues: UnknownValuesSummary;
  totalProcessed: number;
}

function hasImportedChanges(existing: Exercise, incoming: Exercise): boolean {
  return (
    existing.name !== incoming.name ||
    existing.originalName !== incoming.originalName ||
    existing.measurementType !== incoming.measurementType ||
    existing.muscleGroup !== incoming.muscleGroup ||
    existing.equipment !== incoming.equipment ||
    existing.difficulty !== incoming.difficulty ||
    existing.bodyRegion !== incoming.bodyRegion ||
    existing.demoVideoUrl !== incoming.demoVideoUrl ||
    existing.explanationVideoUrl !== incoming.explanationVideoUrl
  );
}

export async function mergeImportedExercises(
  parsed: ParsedImportResult,
  database: CadenciaDatabase = db,
): Promise<ImportSummary> {
  let added = 0;
  let updated = 0;
  let skipped = 0;
  const now = Date.now();

  await database.transaction('rw', database.exercises, async () => {
    const existingList = await database.exercises.toArray();
    const existingById = new Map(existingList.map((ex) => [ex.id, ex]));
    const toWrite: Exercise[] = [];

    for (const incoming of parsed.exercises) {
      const existing = existingById.get(incoming.id);
      if (!existing) {
        toWrite.push(incoming);
        added += 1;
      } else if (existing.userEdited) {
        skipped += 1;
      } else if (hasImportedChanges(existing, incoming)) {
        toWrite.push({
          ...existing,
          ...incoming,
          createdAt: existing.createdAt,
          updatedAt: now,
        });
        updated += 1;
      } else {
        skipped += 1;
      }
    }

    if (toWrite.length > 0) {
      await database.exercises.bulkPut(toWrite);
    }
  });

  return {
    added,
    updated,
    skipped,
    errors: parsed.errors,
    translatedNames: parsed.translatedNames,
    untranslatedNames: parsed.untranslatedNames,
    withDemoVideo: parsed.withDemoVideo,
    withExplanationVideo: parsed.withExplanationVideo,
    unknownValues: parsed.unknownValues,
    totalProcessed: parsed.exercises.length,
  };
}

function parseFileInWorker(
  file: File,
  onProgress: (progress: ImportProgress) => void,
): Promise<ParsedImportResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./import.worker.ts', import.meta.url), {
      type: 'module',
    });

    const cleanup = () => worker.terminate();

    worker.onmessage = (event: MessageEvent<ImportWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        onProgress(msg.progress);
      } else if (msg.type === 'done') {
        cleanup();
        resolve(msg.result);
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.message));
      }
    };

    worker.onerror = () => {
      cleanup();
      reject(new Error('Erro interno ao ler a planilha em segundo plano.'));
    };

    file
      .arrayBuffer()
      .then((buffer) => {
        worker.postMessage({ type: 'parse', buffer }, [buffer]);
      })
      .catch(() => {
        cleanup();
        reject(new Error('Não foi possível ler o arquivo selecionado.'));
      });
  });
}

export async function runSpreadsheetImport(
  file: File,
  onProgress: (progress: ImportProgress) => void,
): Promise<ImportSummary> {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    throw new Error('Selecione um arquivo no formato .xlsx.');
  }

  onProgress({
    phase: 'reading',
    current: 0,
    total: 1,
    message: 'Abrindo arquivo...',
  });

  const parsed = await parseFileInWorker(file, onProgress);

  onProgress({
    phase: 'saving',
    current: 0,
    total: parsed.exercises.length,
    message: 'Salvando exercícios no dispositivo...',
  });

  return mergeImportedExercises(parsed, db);
}
