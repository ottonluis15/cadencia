import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertCircle, CheckCircle2, Download, HelpCircle, Upload } from 'lucide-react';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  exportBackupData,
  importBackupData,
  validateBackupPayload,
  type BackupSummary,
} from '../../db/backup';
import {
  db,
  ensureDefaultProfile,
  normalizeHiddenCategories,
} from '../../db/database';
import type {
  CadenciaBackup,
  HiddenCategories,
  ThemePreference,
} from '../../db/schema';
import { getLocalDateKey } from '../../utils/schedule';
import { CategoryPreferences } from './CategoryPreferences';
import styles from './ProfilePage.module.css';

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Automático',
  light: 'Claro',
  dark: 'Escuro',
};

export function ProfilePage() {
  const profile = useLiveQuery(() => db.profile.get('user'));
  const queriedExercises = useLiveQuery(() => db.exercises.toArray());
  const allExercises = useMemo(() => queriedExercises ?? [], [queriedExercises]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState('');
  const [nameSaved, setNameSaved] = useState(false);

  const [pendingBackup, setPendingBackup] = useState<{
    data: CadenciaBackup;
    summary: BackupSummary;
  } | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  useEffect(() => {
    void ensureDefaultProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  const currentTheme: ThemePreference = profile?.theme ?? 'system';
  const hiddenCategories = normalizeHiddenCategories(profile?.hiddenCategories);

  const handleSaveName = async (event: FormEvent) => {
    event.preventDefault();
    await db.profile.put({
      id: 'user',
      displayName: displayName.trim(),
      theme: currentTheme,
      hiddenCategories,
    });
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2600);
  };

  const handleThemeChange = async (theme: ThemePreference) => {
    await db.profile.put({
      id: 'user',
      displayName: profile?.displayName ?? displayName.trim(),
      theme,
      hiddenCategories,
    });
  };

  const handleHiddenCategoriesChange = async (next: HiddenCategories) => {
    await db.profile.put({
      id: 'user',
      displayName: profile?.displayName ?? displayName.trim(),
      theme: currentTheme,
      hiddenCategories: normalizeHiddenCategories(next),
    });
  };

  const handleExportBackup = async () => {
    setBackupError(null);
    setBackupMessage(null);
    try {
      const payload = await exportBackupData();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `cadencia-backup-${getLocalDateKey(new Date())}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setBackupMessage('Backup exportado com sucesso.');
    } catch {
      setBackupError('Não foi possível gerar o arquivo de backup.');
    }
  };

  const handlePickBackupFile = async (file: File | undefined) => {
    if (!file) return;
    setBackupError(null);
    setBackupMessage(null);
    try {
      const text = await file.text();
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(text);
      } catch {
        setBackupError(
          'O arquivo selecionado não é um JSON válido. Seus dados atuais não foram alterados.',
        );
        return;
      }

      const result = validateBackupPayload(parsedJson);
      if (!result.ok) {
        setBackupError(`${result.error} Seus dados atuais não foram alterados.`);
        return;
      }

      setPendingBackup({ data: result.data, summary: result.summary });
    } catch {
      setBackupError(
        'Não foi possível ler o arquivo selecionado. Seus dados atuais não foram alterados.',
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImportBackup = async () => {
    if (!pendingBackup) return;
    try {
      await importBackupData(pendingBackup.data);
      setPendingBackup(null);
      setBackupMessage('Backup importado com sucesso. Todos os dados foram atualizados.');
    } catch {
      setPendingBackup(null);
      setBackupError(
        'Ocorreu um erro ao salvar o backup. Seus dados anteriores foram preservados.',
      );
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Perfil</h1>
      </header>

      <section className={styles.section} aria-labelledby="dados-pessoais-title">
        <h2 id="dados-pessoais-title" className={styles.sectionTitle}>
          Dados pessoais
        </h2>
        <form onSubmit={handleSaveName} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="profile-display-name" className={styles.label}>
              Nome ou apelido
            </label>
            <div className={styles.inlineRow}>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setNameSaved(false);
                }}
                placeholder="Ex.: Mariana"
                className={styles.input}
              />
              <Button variant="primary" type="submit">
                Salvar
              </Button>
            </div>
            <p className={styles.helper}>Usado na saudação da tela inicial.</p>
            {nameSaved ? (
              <p className={styles.successMsg} role="status">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Nome salvo.</span>
              </p>
            ) : null}
          </div>
        </form>
      </section>

      <section className={styles.section} aria-labelledby="aparencia-title">
        <h2 id="aparencia-title" className={styles.sectionTitle}>
          Aparência
        </h2>
        <div
          className={styles.segmented}
          role="radiogroup"
          aria-label="Escolha o tema do aplicativo"
        >
          {(['system', 'light', 'dark'] as ThemePreference[]).map((theme) => {
            const active = currentTheme === theme;
            return (
              <label
                key={theme}
                className={`${styles.segmentOption} ${
                  active ? styles.segmentActive : ''
                }`}
              >
                <input
                  type="radio"
                  name="theme-preference"
                  value={theme}
                  checked={active}
                  onChange={() => void handleThemeChange(theme)}
                  className="sr-only"
                />
                {THEME_LABELS[theme]}
              </label>
            );
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="categorias-title">
        <h2 id="categorias-title" className={styles.sectionTitle}>
          Categorias visíveis
        </h2>
        <p className={styles.description}>
          Desmarque categorias que você não usa (por exemplo, Argolas em Equipamento)
          para ocultar esses exercícios da biblioteca e dos filtros. Treinos salvos e o
          histórico não são alterados.
        </p>
        <CategoryPreferences
          hiddenCategories={hiddenCategories}
          exercises={allExercises}
          onChange={(next) => void handleHiddenCategoriesChange(next)}
        />
      </section>

      <section className={styles.section} aria-labelledby="backup-title">
        <h2 id="backup-title" className={styles.sectionTitle}>
          Backup do perfil
        </h2>
        <p className={styles.description}>
          Salve seus exercícios, treinos, histórico e preferências em um arquivo JSON para
          guardar ou levar para outro aparelho.
        </p>

        <div className={styles.backupActions}>
          <Button variant="primary" onClick={() => void handleExportBackup()}>
            <Download size={18} aria-hidden="true" />
            <span>Exportar backup</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} aria-hidden="true" />
            <span>Importar backup</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => void handlePickBackupFile(e.target.files?.[0])}
          />
        </div>

        {backupError ? (
          <div className={styles.errorBox} role="alert">
            <AlertCircle size={20} aria-hidden="true" />
            <span>{backupError}</span>
          </div>
        ) : null}

        {backupMessage ? (
          <div className={styles.successMsg} role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{backupMessage}</span>
          </div>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="guia-title">
        <h2 id="guia-title" className={styles.sectionTitle}>
          Guia do aplicativo
        </h2>
        <p className={styles.description}>
          Veja o passo a passo completo para importar a planilha, montar seus treinos e
          usar o cronômetro de descanso.
        </p>
        <Link to="/ajuda" className={styles.guideLink}>
          <HelpCircle size={18} aria-hidden="true" />
          <span>Abrir guia</span>
        </Link>
      </section>

      <ConfirmDialog
        open={Boolean(pendingBackup)}
        title="Importar backup"
        description={
          pendingBackup ? (
            <div className={styles.confirmContent}>
              <p>
                A importação vai <strong>substituir todos os dados atuais</strong> deste
                aparelho pelo conteúdo abaixo:
              </p>
              <dl className={styles.confirmSummary}>
                <div>
                  <dt>Nome no perfil</dt>
                  <dd>{pendingBackup.summary.displayName || 'Não definido'}</dd>
                </div>
                <div>
                  <dt>Tema</dt>
                  <dd>{THEME_LABELS[pendingBackup.summary.theme]}</dd>
                </div>
                <div>
                  <dt>Exercícios</dt>
                  <dd className="tabular">{pendingBackup.summary.exerciseCount}</dd>
                </div>
                <div>
                  <dt>Treinos</dt>
                  <dd className="tabular">{pendingBackup.summary.workoutCount}</dd>
                </div>
                <div>
                  <dt>Treinos no histórico</dt>
                  <dd className="tabular">{pendingBackup.summary.historyCount}</dd>
                </div>
              </dl>
            </div>
          ) : null
        }
        confirmLabel="Importar backup"
        onConfirm={() => void handleConfirmImportBackup()}
        onCancel={() => setPendingBackup(null)}
      />
    </div>
  );
}
