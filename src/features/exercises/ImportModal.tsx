import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import {
  runSpreadsheetImport,
  type ImportSummary,
} from '../../import/importExercises';
import type { ImportProgress } from '../../import/parseSpreadsheet';
import styles from './ImportModal.module.css';

export interface ImportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportModal({ open, onClose }: ImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setDragging(false);
    setImporting(false);
    setProgress(null);
    setSummary(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    if (importing) return;
    reset();
    onClose();
  };

  const processFile = async (file: File | undefined) => {
    if (!file || importing) return;
    setError(null);
    setSummary(null);
    setImporting(true);
    try {
      const result = await runSpreadsheetImport(file, (nextProgress) => {
        setProgress(nextProgress);
      });
      setSummary(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível importar a planilha. Nenhum dado foi alterado.',
      );
    } finally {
      setImporting(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const hasUnknown =
    summary &&
    (summary.unknownValues.difficulty.length > 0 ||
      summary.unknownValues.muscleGroup.length > 0 ||
      summary.unknownValues.equipment.length > 0 ||
      summary.unknownValues.bodyRegion.length > 0);

  const percent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : 10;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Importar planilha"
      footer={
        <div className={styles.footerRow}>
          {summary ? (
            <Button variant="secondary" onClick={reset}>
              Importar outro arquivo
            </Button>
          ) : null}
          <Button variant="primary" onClick={handleClose} disabled={importing}>
            Fechar
          </Button>
        </div>
      }
    >
      <div className={styles.content}>
        {!importing && !summary ? (
          <>
            <p className={styles.intro}>
              Selecione o arquivo{' '}
              <strong>Functional_Fitness_Exercise_Database_(v2.9).xlsx</strong> no seu
              dispositivo. A leitura ocorre localmente, em segundo plano, sem enviar dados
              para a internet.
            </p>
            <p className={styles.note}>
              Reimportar a planilha não duplica exercícios, não apaga os que você criou e
              não sobrescreve suas edições.
            </p>

            <div
              className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void processFile(e.dataTransfer.files[0]);
              }}
            >
              <FileSpreadsheet size={36} aria-hidden="true" className={styles.dropIcon} />
              <p className={styles.dropTitle}>Arraste o arquivo .xlsx para cá</p>
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                <Upload size={18} aria-hidden="true" />
                <span>Escolher arquivo .xlsx</span>
              </Button>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                onChange={(e) => void processFile(e.target.files?.[0])}
              />
            </div>
          </>
        ) : null}

        {importing ? (
          <div className={styles.progressBlock} role="status" aria-live="polite">
            <p className={styles.progressMessage}>
              {progress?.message ?? 'Processando planilha...'}
            </p>
            <div className={styles.progressTrack} aria-hidden="true">
              <div className={styles.progressFill} style={{ width: `${percent}%` }} />
            </div>
          </div>
        ) : null}

        {error ? (
          <div className={styles.errorBox} role="alert">
            <AlertCircle size={20} aria-hidden="true" />
            <div>
              <strong>Falha na importação</strong>
              <p>{error}</p>
            </div>
          </div>
        ) : null}

        {summary ? (
          <div className={styles.summaryBlock}>
            <div className={styles.successHeader}>
              <CheckCircle2 size={22} aria-hidden="true" />
              <strong>Importação concluída</strong>
            </div>

            <dl className={styles.summaryList}>
              <div className={styles.summaryRow}>
                <dt>Novos</dt>
                <dd className="tabular">{summary.added}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Atualizados</dt>
                <dd className="tabular">{summary.updated}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Ignorados (já iguais ou editados por você)</dt>
                <dd className="tabular">{summary.skipped}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Erros</dt>
                <dd className="tabular">{summary.errors.length}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Nomes traduzidos para português</dt>
                <dd className="tabular">{summary.translatedNames}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Nomes mantidos em inglês</dt>
                <dd className="tabular">{summary.untranslatedNames}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Vídeos de demonstração</dt>
                <dd className="tabular">{summary.withDemoVideo}</dd>
              </div>
              <div className={styles.summaryRow}>
                <dt>Vídeos de explicação</dt>
                <dd className="tabular">{summary.withExplanationVideo}</dd>
              </div>
            </dl>

            {hasUnknown ? (
              <div className={styles.unknownBox}>
                <h3>Valores desconhecidos mantidos como no arquivo</h3>
                {summary.unknownValues.difficulty.length > 0 ? (
                  <p>
                    <strong>Nível:</strong> {summary.unknownValues.difficulty.join(', ')}
                  </p>
                ) : null}
                {summary.unknownValues.muscleGroup.length > 0 ? (
                  <p>
                    <strong>Grupo muscular:</strong>{' '}
                    {summary.unknownValues.muscleGroup.join(', ')}
                  </p>
                ) : null}
                {summary.unknownValues.equipment.length > 0 ? (
                  <p>
                    <strong>Equipamento:</strong>{' '}
                    {summary.unknownValues.equipment.join(', ')}
                  </p>
                ) : null}
                {summary.unknownValues.bodyRegion.length > 0 ? (
                  <p>
                    <strong>Região do corpo:</strong>{' '}
                    {summary.unknownValues.bodyRegion.join(', ')}
                  </p>
                ) : null}
              </div>
            ) : null}

            {summary.errors.length > 0 ? (
              <div className={styles.unknownBox}>
                <h3>Detalhes dos erros</h3>
                <ul className={styles.errorList}>
                  {summary.errors.slice(0, 10).map((err, index) => (
                    <li key={index}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
