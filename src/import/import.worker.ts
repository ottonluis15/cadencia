import {
  parseExerciseWorkbook,
  type ImportProgress,
  type ParsedImportResult,
} from './parseSpreadsheet';

export type ImportWorkerRequest = {
  type: 'parse';
  buffer: ArrayBuffer;
};

export type ImportWorkerResponse =
  | { type: 'progress'; progress: ImportProgress }
  | { type: 'done'; result: ParsedImportResult }
  | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const payload = event.data;
  if (payload.type !== 'parse') return;

  try {
    const result = parseExerciseWorkbook(payload.buffer, (progress) => {
      const msg: ImportWorkerResponse = { type: 'progress', progress };
      self.postMessage(msg);
    });
    const doneMsg: ImportWorkerResponse = { type: 'done', result };
    self.postMessage(doneMsg);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Falha ao processar a planilha.';
    const errorMsg: ImportWorkerResponse = { type: 'error', message };
    self.postMessage(errorMsg);
  }
};
