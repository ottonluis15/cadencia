import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FastForward,
  LogOut,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Video,
} from 'lucide-react';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EquipmentIcon } from '../../components/EquipmentIcon';
import { createId, db } from '../../db/database';
import type {
  ActiveSession,
  Exercise,
  SessionExerciseSnapshot,
  WorkoutHistoryEntry,
} from '../../db/schema';
import { playTimerDoneBeep, vibrateTimerDone } from '../../utils/feedback';
import {
  adjustEndTimestamp,
  computeRemainingMs,
  formatClock,
  formatDurationLabel,
} from '../../utils/timer';
import { useWakeLock } from '../../utils/useWakeLock';
import { ExerciseDetailModal } from '../exercises/ExerciseDetailModal';
import { RestTimerRing } from './RestTimerRing';
import styles from './WorkoutExecutionPage.module.css';

function getNextStep(
  exercises: SessionExerciseSnapshot[],
  exIndex: number,
  setIndex: number,
): { exIndex: number; setIndex: number } | null {
  const current = exercises[exIndex];
  if (!current) return null;
  if (setIndex + 1 < current.sets) {
    return { exIndex, setIndex: setIndex + 1 };
  }
  if (exIndex + 1 < exercises.length) {
    return { exIndex: exIndex + 1, setIndex: 0 };
  }
  return null;
}

function buildExerciseFromSnapshot(snap: SessionExerciseSnapshot): Exercise {
  const now = Date.now();
  return {
    id: snap.exerciseId,
    name: snap.name,
    originalName: snap.originalName,
    measurementType: snap.measurementType,
    muscleGroup: snap.muscleGroup,
    equipment: snap.equipment,
    difficulty: snap.difficulty,
    bodyRegion: snap.bodyRegion,
    notes: snap.notes,
    demoVideoUrl: snap.demoVideoUrl,
    explanationVideoUrl: snap.explanationVideoUrl,
    source: 'user',
    userEdited: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function WorkoutExecutionPage() {
  const { workoutId: rawWorkoutId } = useParams();
  const workoutId = rawWorkoutId ? decodeURIComponent(rawWorkoutId) : '';
  const navigate = useNavigate();

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [historyEntry, setHistoryEntry] = useState<WorkoutHistoryEntry | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notesOpen, setNotesOpen] = useState(true);
  const [videoExercise, setVideoExercise] = useState<Exercise | null>(null);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const restFinishedRef = useRef(false);
  const workFinishedRef = useRef(false);
  const finishingWorkoutRef = useRef(false);

  useWakeLock(session?.phase === 'working' || session?.phase === 'resting');

  const persistSession = useCallback(async (next: ActiveSession) => {
    setSession(next);
    await db.activeSession.put(next);
  }, []);

  // Load or initialize session
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const existing = await db.activeSession.get('current');
        if (existing && existing.workoutId === workoutId && existing.phase !== 'completed') {
          if (!cancelled) {
            setSession(existing);
            setNowMs(Date.now());
          }
          return;
        }

        const workout = await db.workouts.get(workoutId);
        if (!workout) {
          if (!cancelled) {
            setLoadError('Treino não encontrado. Ele pode ter sido excluído.');
          }
          return;
        }

        if (workout.items.length === 0) {
          if (!cancelled) {
            setLoadError('Este treino não possui exercícios e não pode ser iniciado.');
          }
          return;
        }

        const allExercises = await db.exercises.toArray();
        const exMap = new Map(allExercises.map((e) => [e.id, e]));

        const snapshots: SessionExerciseSnapshot[] = [];
        for (const item of workout.items) {
          const ex = exMap.get(item.exerciseId);
          if (!ex) continue;
          snapshots.push({
            itemId: item.itemId,
            exerciseId: ex.id,
            name: ex.name,
            originalName: ex.originalName,
            equipment: ex.equipment,
            muscleGroup: ex.muscleGroup,
            difficulty: ex.difficulty,
            bodyRegion: ex.bodyRegion,
            notes: ex.notes,
            demoVideoUrl: ex.demoVideoUrl,
            explanationVideoUrl: ex.explanationVideoUrl,
            measurementType: ex.measurementType,
            sets: Math.max(1, item.sets),
            reps: ex.measurementType === 'reps' ? item.reps ?? 12 : undefined,
            durationSec:
              ex.measurementType === 'time' ? item.durationSec ?? 30 : undefined,
            weightKg: item.weightKg ?? null,
            restSec: Math.max(0, item.restSec ?? 60),
            completedSets: 0,
          });
        }

        if (snapshots.length === 0) {
          if (!cancelled) {
            setLoadError('Os exercícios deste treino não estão mais disponíveis.');
          }
          return;
        }

        const first = snapshots[0];
        const startedAt = Date.now();
        const initialSession: ActiveSession = {
          id: 'current',
          workoutId: workout.id,
          workoutName: workout.name,
          startedAtMs: startedAt,
          phase: 'working',
          currentExerciseIndex: 0,
          currentSetIndex: 0,
          exercises: snapshots,
          restTotalSec: 0,
          restEndTimestampMs: null,
          restPausedRemainingMs: null,
          workTotalSec: first.measurementType === 'time' ? first.durationSec ?? 30 : 0,
          workEndTimestampMs: null,
          workPausedRemainingMs:
            first.measurementType === 'time' ? (first.durationSec ?? 30) * 1000 : null,
          updatedAt: startedAt,
        };

        await db.activeSession.put(initialSession);
        if (!cancelled) {
          setSession(initialSession);
          setNowMs(startedAt);
        }
      } catch {
        if (!cancelled) {
          setLoadError('Não foi possível carregar o treino.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [workoutId]);

  // Keep clock accurate using timestamps even after screen lock / tab switch
  useEffect(() => {
    if (!session || session.phase === 'completed') return;

    const tick = () => setNowMs(Date.now());
    const interval = window.setInterval(tick, 200);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [session]);

  const advanceAfterRest = useCallback(
    async (currentSession: ActiveSession) => {
      const nextStep = getNextStep(
        currentSession.exercises,
        currentSession.currentExerciseIndex,
        currentSession.currentSetIndex,
      );
      if (!nextStep) return;

      const nextEx = currentSession.exercises[nextStep.exIndex];
      const now = Date.now();
      const workSec = nextEx.measurementType === 'time' ? nextEx.durationSec ?? 30 : 0;

      const updated: ActiveSession = {
        ...currentSession,
        phase: 'working',
        currentExerciseIndex: nextStep.exIndex,
        currentSetIndex: nextStep.setIndex,
        restTotalSec: 0,
        restEndTimestampMs: null,
        restPausedRemainingMs: null,
        workTotalSec: workSec,
        workEndTimestampMs: null,
        workPausedRemainingMs: workSec > 0 ? workSec * 1000 : null,
        updatedAt: now,
      };
      workFinishedRef.current = false;
      restFinishedRef.current = false;
      await persistSession(updated);
    },
    [persistSession],
  );

  // Detect rest timer completion
  useEffect(() => {
    if (!session || session.phase !== 'resting') {
      restFinishedRef.current = false;
      return;
    }
    if (session.restPausedRemainingMs !== null || session.restEndTimestampMs === null) {
      return;
    }
    const remaining = computeRemainingMs(session.restEndTimestampMs, null, nowMs);
    if (remaining <= 0 && !restFinishedRef.current) {
      restFinishedRef.current = true;
      playTimerDoneBeep();
      vibrateTimerDone();
      void advanceAfterRest(session);
    }
  }, [session, nowMs, advanceAfterRest]);

  // Detect timed-exercise countdown completion
  useEffect(() => {
    if (!session || session.phase !== 'working') {
      workFinishedRef.current = false;
      return;
    }
    if (session.workPausedRemainingMs !== null || session.workEndTimestampMs === null) {
      return;
    }
    const remaining = computeRemainingMs(session.workEndTimestampMs, null, nowMs);
    if (remaining <= 0 && !workFinishedRef.current) {
      workFinishedRef.current = true;
      playTimerDoneBeep();
      vibrateTimerDone();
      void persistSession({
        ...session,
        workEndTimestampMs: null,
        workPausedRemainingMs: 0,
        updatedAt: Date.now(),
      });
    }
  }, [session, nowMs, persistSession]);

  const handleCompleteSet = async () => {
    if (!session || finishingWorkoutRef.current) return;
    const now = Date.now();
    const updatedExercises = session.exercises.map((ex, idx) =>
      idx === session.currentExerciseIndex
        ? { ...ex, completedSets: Math.min(ex.sets, ex.completedSets + 1) }
        : ex,
    );

    const nextStep = getNextStep(
      updatedExercises,
      session.currentExerciseIndex,
      session.currentSetIndex,
    );

    // Last set of last exercise: skip rest and save history immediately
    if (!nextStep) {
      finishingWorkoutRef.current = true;
      const totalSetsCompleted = updatedExercises.reduce(
        (sum, ex) => sum + ex.completedSets,
        0,
      );
      const entry: WorkoutHistoryEntry = {
        id: createId('hst'),
        workoutId: session.workoutId,
        workoutName: session.workoutName,
        startedAt: session.startedAtMs,
        completedAt: now,
        durationSec: Math.max(1, Math.round((now - session.startedAtMs) / 1000)),
        totalSetsCompleted,
        exercises: updatedExercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          name: ex.name,
          equipment: ex.equipment,
          muscleGroup: ex.muscleGroup,
          measurementType: ex.measurementType,
          setsCompleted: ex.completedSets,
          targetSets: ex.sets,
          reps: ex.reps,
          durationSec: ex.durationSec,
          weightKg: ex.weightKg,
          restSec: ex.restSec,
        })),
      };

      await db.transaction('rw', [db.workoutHistory, db.activeSession], async () => {
        await db.workoutHistory.put(entry);
        await db.activeSession.delete('current');
      });

      setHistoryEntry(entry);
      setSession({
        ...session,
        exercises: updatedExercises,
        phase: 'completed',
        updatedAt: now,
      });
      return;
    }

    const currentEx = updatedExercises[session.currentExerciseIndex];
    const restSec = Math.max(0, currentEx.restSec);

    if (restSec === 0) {
      const nextEx = updatedExercises[nextStep.exIndex];
      const workSec = nextEx.measurementType === 'time' ? nextEx.durationSec ?? 30 : 0;
      await persistSession({
        ...session,
        exercises: updatedExercises,
        phase: 'working',
        currentExerciseIndex: nextStep.exIndex,
        currentSetIndex: nextStep.setIndex,
        restTotalSec: 0,
        restEndTimestampMs: null,
        restPausedRemainingMs: null,
        workTotalSec: workSec,
        workEndTimestampMs: null,
        workPausedRemainingMs: workSec > 0 ? workSec * 1000 : null,
        updatedAt: now,
      });
      return;
    }

    restFinishedRef.current = false;
    await persistSession({
      ...session,
      exercises: updatedExercises,
      phase: 'resting',
      restTotalSec: restSec,
      restEndTimestampMs: now + restSec * 1000,
      restPausedRemainingMs: null,
      workEndTimestampMs: null,
      workPausedRemainingMs: null,
      updatedAt: now,
    });
    setNowMs(now);
  };

  const handleToggleRestPause = async () => {
    if (!session || session.phase !== 'resting') return;
    const now = Date.now();
    if (session.restPausedRemainingMs === null) {
      const remaining = computeRemainingMs(session.restEndTimestampMs, null, now);
      await persistSession({
        ...session,
        restEndTimestampMs: null,
        restPausedRemainingMs: remaining,
        updatedAt: now,
      });
    } else {
      await persistSession({
        ...session,
        restEndTimestampMs: now + session.restPausedRemainingMs,
        restPausedRemainingMs: null,
        updatedAt: now,
      });
    }
    setNowMs(now);
  };

  const handleAdjustRest = async (deltaSec: number) => {
    if (!session || session.phase !== 'resting') return;
    const now = Date.now();
    const nextTimer = adjustEndTimestamp(
      session.restEndTimestampMs,
      session.restPausedRemainingMs,
      deltaSec,
      now,
    );
    const remaining = computeRemainingMs(
      nextTimer.endTimestampMs,
      nextTimer.pausedRemainingMs,
      now,
    );
    const nextTotalSec = Math.max(session.restTotalSec, Math.ceil(remaining / 1000));
    await persistSession({
      ...session,
      restTotalSec: nextTotalSec,
      restEndTimestampMs: nextTimer.endTimestampMs,
      restPausedRemainingMs: nextTimer.pausedRemainingMs,
      updatedAt: now,
    });
    setNowMs(now);
  };

  const handleToggleWorkTimer = async () => {
    if (!session || session.phase !== 'working') return;
    const now = Date.now();
    if (session.workPausedRemainingMs !== null) {
      const startMs =
        session.workPausedRemainingMs > 0
          ? session.workPausedRemainingMs
          : session.workTotalSec * 1000;
      workFinishedRef.current = false;
      await persistSession({
        ...session,
        workEndTimestampMs: now + startMs,
        workPausedRemainingMs: null,
        updatedAt: now,
      });
    } else {
      const remaining = computeRemainingMs(session.workEndTimestampMs, null, now);
      await persistSession({
        ...session,
        workEndTimestampMs: null,
        workPausedRemainingMs: remaining,
        updatedAt: now,
      });
    }
    setNowMs(now);
  };

  const handleResetWorkTimer = async () => {
    if (!session || session.phase !== 'working') return;
    workFinishedRef.current = false;
    await persistSession({
      ...session,
      workEndTimestampMs: null,
      workPausedRemainingMs: session.workTotalSec * 1000,
      updatedAt: Date.now(),
    });
  };

  const handleExitKeepProgress = () => {
    setExitConfirmOpen(false);
    navigate('/');
  };

  const handleExitDiscard = async () => {
    await db.activeSession.delete('current');
    setExitConfirmOpen(false);
    navigate('/');
  };

  const openVideoForCurrent = async (snap: SessionExerciseSnapshot) => {
    const fresh = await db.exercises.get(snap.exerciseId);
    setVideoExercise(fresh ?? buildExerciseFromSnapshot(snap));
  };

  if (loading) {
    return (
      <div className={styles.centeredPage}>
        <p role="status">Preparando treino...</p>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className={styles.centeredPage}>
        <div className={styles.errorCard}>
          <h1>Não foi possível iniciar o treino</h1>
          <p>{loadError ?? 'Treino indisponível.'}</p>
          <Link to="/" className={styles.backLink}>
            Voltar para Treinos
          </Link>
        </div>
      </div>
    );
  }

  // Summary view after last set (no rest screen)
  if (session.phase === 'completed' && historyEntry) {
    return (
      <div className={styles.summaryPage}>
        <div className={styles.summaryInner}>
          <div className={styles.summaryBanner}>
            <CheckCircle2 size={36} aria-hidden="true" />
            <div>
              <h1 className={styles.summaryTitle}>Treino concluído</h1>
              <p className={styles.summaryWorkout}>{historyEntry.workoutName}</p>
            </div>
          </div>

          <dl className={styles.summaryStats}>
            <div className={styles.statRow}>
              <dt>Tempo total</dt>
              <dd className="tabular">{formatDurationLabel(historyEntry.durationSec)}</dd>
            </div>
            <div className={styles.statRow}>
              <dt>Séries concluídas</dt>
              <dd className="tabular">{historyEntry.totalSetsCompleted}</dd>
            </div>
            <div className={styles.statRow}>
              <dt>Exercícios</dt>
              <dd className="tabular">{historyEntry.exercises.length}</dd>
            </div>
          </dl>

          <section className={styles.summaryListSection}>
            <h2>Resumo dos exercícios</h2>
            <ul className={styles.summaryList}>
              {historyEntry.exercises.map((ex, idx) => (
                <li key={`${ex.exerciseId}-${idx}`} className={styles.summaryItem}>
                  <span className={styles.summaryItemName}>{ex.name}</span>
                  <span className={styles.summaryItemMeta}>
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
          </section>

          <div className={styles.summaryActions}>
            <Button variant="primary" onClick={() => navigate('/')}>
              Voltar para Treinos
            </Button>
            <Button variant="secondary" onClick={() => navigate('/historico')}>
              Ver Histórico
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const currentExercise = session.exercises[session.currentExerciseIndex];
  const elapsedSec = Math.max(0, Math.floor((nowMs - session.startedAtMs) / 1000));
  const nextStep = getNextStep(
    session.exercises,
    session.currentExerciseIndex,
    session.currentSetIndex,
  );
  const isFinalSet = nextStep === null;

  // Rest screen with signature yellow competition plate ring
  if (session.phase === 'resting') {
    const restRemainingMs = computeRemainingMs(
      session.restEndTimestampMs,
      session.restPausedRemainingMs,
      nowMs,
    );
    const isPaused = session.restPausedRemainingMs !== null;
    const nextExercise = nextStep ? session.exercises[nextStep.exIndex] : null;

    return (
      <div className={styles.page}>
        <header className={styles.topBar}>
          <div className={styles.topInfo}>
            <span className={styles.workoutTitle}>{session.workoutName}</span>
            <span className={`${styles.elapsed} tabular`}>
              {formatClock(elapsedSec)}
            </span>
          </div>
          <Button variant="secondary" onClick={() => setExitConfirmOpen(true)}>
            <LogOut size={18} aria-hidden="true" />
            <span>Sair</span>
          </Button>
        </header>

        <main className={styles.restMain}>
          <RestTimerRing
            remainingMs={restRemainingMs}
            totalSec={session.restTotalSec}
            paused={isPaused}
          />

          <div className={styles.restControls}>
            <Button
              variant="secondary"
              onClick={() => void handleAdjustRest(-15)}
              aria-label="Diminuir 15 segundos"
            >
              <Minus size={18} aria-hidden="true" />
              <span>15 s</span>
            </Button>

            <Button
              variant="rest"
              onClick={() => void handleToggleRestPause()}
            >
              {isPaused ? (
                <>
                  <Play size={18} aria-hidden="true" />
                  <span>Continuar</span>
                </>
              ) : (
                <>
                  <Pause size={18} aria-hidden="true" />
                  <span>Pausar</span>
                </>
              )}
            </Button>

            <Button
              variant="secondary"
              onClick={() => void handleAdjustRest(15)}
              aria-label="Aumentar 15 segundos"
            >
              <Plus size={18} aria-hidden="true" />
              <span>15 s</span>
            </Button>
          </div>

          <Button
            variant="ghost"
            onClick={() => void advanceAfterRest(session)}
            className={styles.skipBtn}
          >
            <FastForward size={18} aria-hidden="true" />
            <span>Pular</span>
          </Button>

          {nextExercise && nextStep ? (
            <div className={styles.nextUp}>
              <span className={styles.nextUpLabel}>A seguir:</span>{' '}
              <strong>{nextExercise.name}</strong>, Série {nextStep.setIndex + 1} de{' '}
              {nextExercise.sets}
            </div>
          ) : null}
        </main>

        <ConfirmDialog
          open={exitConfirmOpen}
          title="Sair do treino"
          description={
            <p>
              Você pode sair e retomar depois usando <strong>Continuar treino</strong>,
              ou descartar o progresso atual.
            </p>
          }
          cancelLabel="Continuar treinando"
          secondaryActionLabel="Descartar"
          onSecondaryAction={() => void handleExitDiscard()}
          confirmLabel="Sair"
          variant="primary"
          onConfirm={handleExitKeepProgress}
          onCancel={() => setExitConfirmOpen(false)}
        />
      </div>
    );
  }

  // Working view
  const workRemainingMs = computeRemainingMs(
    session.workEndTimestampMs,
    session.workPausedRemainingMs,
    nowMs,
  );
  const isWorkRunning = session.workPausedRemainingMs === null && session.workEndTimestampMs !== null;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topInfo}>
          <span className={styles.workoutTitle}>{session.workoutName}</span>
          <span className={`${styles.elapsed} tabular`}>{formatClock(elapsedSec)}</span>
        </div>
        <Button variant="secondary" onClick={() => setExitConfirmOpen(true)}>
          <LogOut size={18} aria-hidden="true" />
          <span>Sair</span>
        </Button>
      </header>

      <main className={styles.workingMain}>
        <section className={styles.currentCard} aria-label="Exercício atual">
          <p className={`${styles.setCounter} tabular`}>
            Série {session.currentSetIndex + 1} de {currentExercise.sets}
          </p>
          <div className={styles.currentHeader}>
            <EquipmentIcon
              equipment={currentExercise.equipment}
              size={30}
              className={styles.currentIcon}
            />
            <h1 className={styles.currentName}>{currentExercise.name}</h1>
          </div>

          <p className={styles.prescription}>
            {currentExercise.measurementType === 'time'
              ? `${currentExercise.durationSec ?? 30} s`
              : `${currentExercise.reps ?? 12} repetições`}
            {currentExercise.weightKg !== null && currentExercise.weightKg !== undefined
              ? ` · ${currentExercise.weightKg} kg`
              : ''}
            {` · Descanso ${currentExercise.restSec} s`}
          </p>

          {currentExercise.measurementType === 'time' ? (
            <div className={styles.workTimerBox}>
              <span className={`${styles.workClock} tabular`}>
                {formatClock(Math.ceil(workRemainingMs / 1000))}
              </span>
              <div className={styles.workTimerActions}>
                <Button variant="rest" onClick={() => void handleToggleWorkTimer()}>
                  {isWorkRunning ? (
                    <>
                      <Pause size={18} aria-hidden="true" />
                      <span>Pausar</span>
                    </>
                  ) : (
                    <>
                      <Play size={18} aria-hidden="true" />
                      <span>Iniciar</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void handleResetWorkTimer()}
                  aria-label="Reiniciar contagem"
                >
                  <RotateCcw size={18} aria-hidden="true" />
                  <span>Reiniciar</span>
                </Button>
              </div>
            </div>
          ) : null}

          <div className={styles.quickAccessRow}>
            <Button
              variant="secondary"
              onClick={() => void openVideoForCurrent(currentExercise)}
            >
              <Video size={18} aria-hidden="true" />
              <span>Vídeos</span>
            </Button>

            {currentExercise.notes ? (
              <Button
                variant="secondary"
                aria-expanded={notesOpen}
                onClick={() => setNotesOpen((prev) => !prev)}
              >
                {notesOpen ? (
                  <ChevronUp size={18} aria-hidden="true" />
                ) : (
                  <ChevronDown size={18} aria-hidden="true" />
                )}
                <span>Observações</span>
              </Button>
            ) : null}
          </div>

          {currentExercise.notes && notesOpen ? (
            <div className={styles.notesBox}>{currentExercise.notes}</div>
          ) : null}
        </section>

        <section className={styles.queueSection} aria-labelledby="fila-exercicios">
          <h2 id="fila-exercicios" className={styles.queueTitle}>
            Exercícios do treino
          </h2>
          <ul className={styles.queueList}>
            {session.exercises.map((ex, idx) => {
              const isCurrent = idx === session.currentExerciseIndex;
              const isDone = ex.completedSets >= ex.sets;
              return (
                <li
                  key={ex.itemId}
                  className={`${styles.queueRow} ${
                    isCurrent ? styles.queueCurrent : ''
                  } ${isDone ? styles.queueDone : ''}`}
                >
                  <div className={styles.queueInfo}>
                    <span className={styles.queueName}>{ex.name}</span>
                    <span className={styles.queueMeta}>
                      {ex.sets} ×{' '}
                      {ex.measurementType === 'time'
                        ? `${ex.durationSec ?? 30} s`
                        : `${ex.reps ?? 12} rep.`}
                      {ex.weightKg !== null && ex.weightKg !== undefined
                        ? ` · ${ex.weightKg} kg`
                        : ''}
                    </span>
                  </div>
                  <span className={`${styles.queueProgress} tabular`}>
                    {isDone ? (
                      <CheckCircle2 size={20} aria-label="Concluído" />
                    ) : (
                      `${ex.completedSets}/${ex.sets}`
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <footer className={styles.fixedBottom}>
        <Button
          variant="primary"
          fullWidth
          onClick={() => void handleCompleteSet()}
          className={styles.completeBtn}
        >
          {isFinalSet ? 'Concluir treino' : 'Concluir série'}
        </Button>
      </footer>

      <ExerciseDetailModal
        exercise={videoExercise}
        onClose={() => setVideoExercise(null)}
      />

      <ConfirmDialog
        open={exitConfirmOpen}
        title="Sair do treino"
        description={
          <p>
            Você pode sair e retomar depois usando <strong>Continuar treino</strong>, ou
            descartar o progresso atual.
          </p>
        }
        cancelLabel="Continuar treinando"
        secondaryActionLabel="Descartar"
        onSecondaryAction={() => void handleExitDiscard()}
        confirmLabel="Sair"
        variant="primary"
        onConfirm={handleExitKeepProgress}
        onCancel={() => setExitConfirmOpen(false)}
      />
    </div>
  );
}
