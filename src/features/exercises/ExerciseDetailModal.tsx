import { useEffect, useState } from 'react';
import { ExternalLink, Play, Trash2, WifiOff } from 'lucide-react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { db } from '../../db/database';
import type { Exercise } from '../../db/schema';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  parseYouTubeUrl,
} from '../../utils/youtube';
import styles from './ExerciseDetailModal.module.css';

export interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
  onEdit?: (exercise: Exercise) => void;
}

type VideoSlot = 'demo' | 'explanation';

interface VideoSlotBlockProps {
  label: string;
  url: string | undefined;
  isOnline: boolean;
  onSaveUrl: (canonicalUrl: string | undefined) => Promise<void>;
}

function VideoSlotBlock({ label, url, isOnline, onSaveUrl }: VideoSlotBlockProps) {
  const [playing, setPlaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(url ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(url ?? '');
    setPlaying(false);
    setEditing(false);
    setError('');
  }, [url]);

  const parsed = url ? parseYouTubeUrl(url) : null;
  const videoId = parsed?.valid ? parsed.videoId : null;

  const handleSave = async () => {
    const res = parseYouTubeUrl(draft);
    if (!res.valid) {
      setError(res.error ?? 'Link inválido.');
      return;
    }
    setSaving(true);
    try {
      await onSaveUrl(res.canonicalUrl ?? undefined);
      setEditing(false);
      setError('');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      await onSaveUrl(undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.videoBlock}>
      <div className={styles.videoHeader}>
        <h4 className={styles.videoTitle}>{label}</h4>
        {!editing ? (
          <div className={styles.videoHeaderActions}>
            <button
              type="button"
              className={styles.textAction}
              onClick={() => {
                setDraft(url ?? '');
                setEditing(true);
                setError('');
              }}
            >
              {videoId ? 'Trocar link' : 'Adicionar link'}
            </button>
            {videoId ? (
              <button
                type="button"
                className={`${styles.textAction} ${styles.textDanger}`}
                onClick={() => void handleRemove()}
                disabled={saving}
                aria-label={`Remover vídeo de ${label.toLowerCase()}`}
              >
                <Trash2 size={16} aria-hidden="true" />
                <span>Remover</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {editing ? (
        <div className={styles.editLinkBox}>
          <label className="sr-only" htmlFor={`video-input-${label}`}>
            Link do YouTube para {label}
          </label>
          <input
            id={`video-input-${label}`}
            type="url"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError('');
            }}
            placeholder="https://youtu.be/... ou https://www.youtube.com/watch?v=..."
            className={styles.linkInput}
          />
          {error ? (
            <p className={styles.linkError} role="alert">
              {error}
            </p>
          ) : null}
          <div className={styles.editLinkActions}>
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(false);
                setError('');
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleSave()}
              disabled={saving}
            >
              Salvar link
            </Button>
          </div>
        </div>
      ) : videoId ? (
        isOnline ? (
          <div className={styles.mediaArea}>
            <div className={styles.aspectBox}>
              {playing ? (
                <iframe
                  src={getYouTubeEmbedUrl(videoId)}
                  title={`${label} no YouTube`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className={styles.iframe}
                />
              ) : (
                <button
                  type="button"
                  className={styles.thumbButton}
                  onClick={() => setPlaying(true)}
                  aria-label={`Reproduzir vídeo de ${label.toLowerCase()}`}
                >
                  <img
                    src={getYouTubeThumbnailUrl(videoId)}
                    alt={`Miniatura: ${label}`}
                    className={styles.thumbImg}
                    loading="lazy"
                  />
                  <span className={styles.playOverlay} aria-hidden="true">
                    <Play size={28} fill="currentColor" />
                  </span>
                </button>
              )}
            </div>
            <a
              href={`https://www.youtube.com/watch?v=${videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.externalLink}
            >
              <ExternalLink size={16} aria-hidden="true" />
              <span>Abrir no YouTube</span>
            </a>
          </div>
        ) : (
          <div className={styles.offlineBox}>
            <WifiOff size={20} aria-hidden="true" />
            <p>
              Você está offline. Os vídeos e miniaturas do YouTube ficam disponíveis
              quando houver conexão.
            </p>
          </div>
        )
      ) : (
        <p className={styles.emptyVideo}>Sem vídeo</p>
      )}
    </div>
  );
}

export function ExerciseDetailModal({
  exercise,
  onClose,
  onEdit,
}: ExerciseDetailModalProps) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [localExercise, setLocalExercise] = useState<Exercise | null>(exercise);

  useEffect(() => {
    setLocalExercise(exercise);
  }, [exercise]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!localExercise) return null;

  const updateVideoSlot = async (slot: VideoSlot, canonicalUrl: string | undefined) => {
    const updated: Exercise = {
      ...localExercise,
      demoVideoUrl: slot === 'demo' ? canonicalUrl : localExercise.demoVideoUrl,
      explanationVideoUrl:
        slot === 'explanation' ? canonicalUrl : localExercise.explanationVideoUrl,
      userEdited: true,
      updatedAt: Date.now(),
    };
    await db.exercises.put(updated);
    setLocalExercise(updated);
  };

  const showOriginal =
    localExercise.originalName &&
    localExercise.originalName.trim().toLowerCase() !==
      localExercise.name.trim().toLowerCase();

  return (
    <Modal
      open={Boolean(localExercise)}
      onClose={onClose}
      title={localExercise.name}
      subtitle={showOriginal ? `Original: ${localExercise.originalName}` : undefined}
      footer={
        <div className={styles.footerRow}>
          {onEdit ? (
            <Button variant="secondary" onClick={() => onEdit(localExercise)}>
              Editar exercício
            </Button>
          ) : null}
          <Button variant="primary" onClick={onClose}>
            Fechar
          </Button>
        </div>
      }
    >
      <div className={styles.content}>
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Informações</h3>
          <dl className={styles.metaList}>
            <div className={styles.metaRow}>
              <dt>Método de medição</dt>
              <dd>
                {localExercise.measurementType === 'time' ? 'Tempo' : 'Repetições'}
              </dd>
            </div>
            <div className={styles.metaRow}>
              <dt>Grupo muscular</dt>
              <dd>{localExercise.muscleGroup}</dd>
            </div>
            <div className={styles.metaRow}>
              <dt>Equipamento</dt>
              <dd>{localExercise.equipment}</dd>
            </div>
            <div className={styles.metaRow}>
              <dt>Nível de dificuldade</dt>
              <dd>{localExercise.difficulty || 'Não informado'}</dd>
            </div>
            <div className={styles.metaRow}>
              <dt>Região do corpo</dt>
              <dd>{localExercise.bodyRegion || 'Não informada'}</dd>
            </div>
            <div className={styles.metaRow}>
              <dt>Observações</dt>
              <dd className={styles.notesValue}>
                {localExercise.notes || 'Sem observações'}
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Vídeos</h3>
          <div className={styles.videosList}>
            <VideoSlotBlock
              label="Demonstração"
              url={localExercise.demoVideoUrl}
              isOnline={isOnline}
              onSaveUrl={(nextUrl) => updateVideoSlot('demo', nextUrl)}
            />
            <VideoSlotBlock
              label="Explicação"
              url={localExercise.explanationVideoUrl}
              isOnline={isOnline}
              onSaveUrl={(nextUrl) => updateVideoSlot('explanation', nextUrl)}
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
