import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { db } from '../../db/database';
import { formatDurationLabel } from '../../utils/timer';
import styles from './HistoryPage.module.css';

function formatLocalDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function HistoryPage() {
  const entries = useLiveQuery(() =>
    db.workoutHistory.orderBy('completedAt').reverse().toArray(),
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loading = entries === undefined;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Histórico</h1>
      </header>

      {loading ? (
        <p className={styles.stateMessage} role="status">
          Carregando histórico...
        </p>
      ) : entries.length === 0 ? (
        <section className={styles.emptyState}>
          <h2>Nenhum treino concluído ainda</h2>
          <p>
            Quando você finalizar um treino, ele aparecerá aqui com a data, o tempo
            levado e uma cópia congelada dos exercícios realizados.
          </p>
          <Link to="/" className={styles.ctaLink}>
            Ir para Treinos
          </Link>
        </section>
      ) : (
        <ul className={styles.list}>
          {entries.map((entry) => {
            const isExpanded = expandedId === entry.id;
            return (
              <li key={entry.id} className={styles.item}>
                <button
                  type="button"
                  className={styles.rowButton}
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                >
                  <div className={styles.rowMain}>
                    <h2 className={styles.workoutName}>{entry.workoutName}</h2>
                    <p className={styles.meta}>
                      {formatLocalDateTime(entry.completedAt)}
                    </p>
                  </div>
                  <div className={styles.rowRight}>
                    <div className={styles.stats}>
                      <span className={`${styles.duration} tabular`}>
                        {formatDurationLabel(entry.durationSec)}
                      </span>
                      <span className={styles.setsCount}>
                        {entry.totalSetsCompleted}{' '}
                        {entry.totalSetsCompleted === 1 ? 'série' : 'séries'}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={20} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={20} aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isExpanded ? (
                  <div className={styles.details}>
                    <ul className={styles.exerciseList}>
                      {entry.exercises.map((ex, idx) => (
                        <li
                          key={`${entry.id}-${ex.exerciseId}-${idx}`}
                          className={styles.exerciseRow}
                        >
                          <span className={styles.exerciseName}>{ex.name}</span>
                          <span className={styles.exerciseMeta}>
                            {ex.setsCompleted}/{ex.targetSets} séries ·{' '}
                            {ex.measurementType === 'time'
                              ? `${ex.durationSec ?? 30} s`
                              : `${ex.reps ?? 12} rep.`}
                            {ex.weightKg !== null && ex.weightKg !== undefined
                              ? ` · ${ex.weightKg} kg`
                              : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
