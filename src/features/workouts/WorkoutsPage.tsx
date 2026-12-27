import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileSpreadsheet, Play, Plus } from 'lucide-react';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { db } from '../../db/database';
import type { Workout } from '../../db/schema';
import {
  formatDaysOfWeek,
  getCurrentWeekDays,
  getDayWorkoutHeading,
  isWorkoutScheduledForDay,
} from '../../utils/schedule';
import { ImportModal } from '../exercises/ImportModal';
import { WorkoutFormModal } from './WorkoutFormModal';
import styles from './WorkoutsPage.module.css';

export function WorkoutsPage() {
  const navigate = useNavigate();
  const profile = useLiveQuery(() => db.profile.get('user'));
  const workouts = useLiveQuery(() => db.workouts.orderBy('name').toArray());
  const exerciseCount = useLiveQuery(() => db.exercises.count());
  const activeSession = useLiveQuery(() => db.activeSession.get('current'));

  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const todayDay = weekDays.find((d) => d.isToday) ?? weekDays[0];
  const [selectedDateKey, setSelectedDateKey] = useState(todayDay.dateKey);

  const selectedDay =
    weekDays.find((d) => d.dateKey === selectedDateKey) ?? todayDay;

  const [formOpen, setFormOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);
  const [deletingWorkout, setDeletingWorkout] = useState<Workout | null>(null);
  const [discardSessionOpen, setDiscardSessionOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const displayName = profile?.displayName.trim() ?? '';
  const greeting = displayName ? `Olá, ${displayName}` : 'Olá';

  const dayWorkouts = useMemo(() => {
    if (!workouts) return [];
    return workouts.filter((w) => isWorkoutScheduledForDay(w, selectedDay.dayOfWeek));
  }, [workouts, selectedDay]);

  const openCreateWorkout = () => {
    setEditingWorkout(null);
    setFormOpen(true);
  };

  const openEditWorkout = (workout: Workout) => {
    setEditingWorkout(workout);
    setFormOpen(true);
  };

  const handleConfirmDeleteWorkout = async () => {
    if (!deletingWorkout) return;
    await db.workouts.delete(deletingWorkout.id);
    if (activeSession?.workoutId === deletingWorkout.id) {
      await db.activeSession.delete('current');
    }
    setDeletingWorkout(null);
  };

  const handleDiscardSession = async () => {
    await db.activeSession.delete('current');
    setDiscardSessionOpen(false);
  };

  const loading = workouts === undefined || exerciseCount === undefined;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.greeting}>{greeting}</h1>
      </header>

      {activeSession ? (
        <section className={styles.resumeBar} aria-label="Treino em andamento">
          <div className={styles.resumeText}>
            <strong>{activeSession.workoutName}</strong>
            <span>Treino em andamento. Retome de onde parou.</span>
          </div>
          <div className={styles.resumeActions}>
            <Button
              variant="secondary"
              onClick={() => setDiscardSessionOpen(true)}
            >
              Descartar
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate(`/execucao/${encodeURIComponent(activeSession.workoutId)}`)}
            >
              <Play size={18} aria-hidden="true" />
              <span>Continuar treino</span>
            </Button>
          </div>
        </section>
      ) : null}

      {!loading && exerciseCount === 0 ? (
        <section className={styles.libraryNotice}>
          <div className={styles.libraryText}>
            <h2>Biblioteca de exercícios vazia</h2>
            <p>
              Importe a planilha para carregar todos os exercícios ou crie os seus
              manualmente ao montar um treino.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet size={18} aria-hidden="true" />
            <span>Importar planilha</span>
          </Button>
        </section>
      ) : null}

      <section className={styles.weekSection} aria-labelledby="esta-semana-heading">
        <h2 id="esta-semana-heading" className={styles.sectionTitle}>
          Esta semana
        </h2>
        <div className={styles.weekStrip} role="group" aria-label="Dias da semana">
          {weekDays.map((day) => {
            const isSelected = day.dateKey === selectedDay.dateKey;
            const hasWorkouts = Boolean(
              workouts?.some((w) => isWorkoutScheduledForDay(w, day.dayOfWeek)),
            );
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(day.dateKey)}
                aria-pressed={isSelected}
                aria-label={`${day.fullLabel}, dia ${day.dayNumber}${
                  day.isToday ? ' (hoje)' : ''
                }${hasWorkouts ? ', com treino' : ''}`}
                className={`${styles.dayCell} ${day.isToday ? styles.dayToday : ''} ${
                  isSelected ? styles.daySelected : ''
                }`}
              >
                <span className={styles.dayShort}>{day.shortLabel}</span>
                <span className={`${styles.dayCircle} tabular`}>{day.dayNumber}</span>
                <span
                  className={`${styles.dayMarker} ${
                    hasWorkouts ? styles.dayMarkerActive : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.dayWorkoutsSection} aria-labelledby="treino-dia-heading">
        <div className={styles.dayHeader}>
          <h2 id="treino-dia-heading" className={styles.sectionTitle}>
            {getDayWorkoutHeading(selectedDay)}
          </h2>
          {!loading && (workouts?.length ?? 0) > 0 ? (
            <Button variant="primary" onClick={openCreateWorkout}>
              <Plus size={18} aria-hidden="true" />
              <span>Novo treino</span>
            </Button>
          ) : null}
        </div>

        {loading ? (
          <p className={styles.stateMessage} role="status">
            Carregando treinos...
          </p>
        ) : workouts.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Você ainda não criou nenhum treino.</p>
            <div className={styles.emptyActions}>
              <Button variant="primary" onClick={openCreateWorkout}>
                <Plus size={18} aria-hidden="true" />
                <span>Criar primeiro treino</span>
              </Button>
              <Link to="/ajuda" className={styles.guideLink}>
                Ver o guia
              </Link>
            </div>
          </div>
        ) : dayWorkouts.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Nenhum treino neste dia</p>
            <div className={styles.emptyActions}>
              <Button variant="primary" onClick={openCreateWorkout}>
                <Plus size={18} aria-hidden="true" />
                <span>Novo treino</span>
              </Button>
            </div>
          </div>
        ) : (
          <ul className={styles.workoutList}>
            {dayWorkouts.map((workout) => {
              const count = workout.items.length;
              const canStart = count > 0;
              return (
                <li key={workout.id} className={styles.workoutRow}>
                  <div className={styles.workoutInfo}>
                    <h3 className={styles.workoutName}>{workout.name}</h3>
                    <p className={styles.workoutMeta}>
                      <span className="tabular">
                        {count} {count === 1 ? 'exercício' : 'exercícios'}
                      </span>{' '}
                      · {formatDaysOfWeek(workout.daysOfWeek)}
                    </p>
                    {!canStart ? (
                      <p className={styles.workoutHint}>
                        Adicione pelo menos um exercício para iniciar.
                      </p>
                    ) : null}
                  </div>
                  <div className={styles.workoutActions}>
                    <Button
                      variant="primary"
                      disabled={!canStart}
                      onClick={() =>
                        navigate(`/execucao/${encodeURIComponent(workout.id)}`)
                      }
                    >
                      <Play size={18} aria-hidden="true" />
                      <span>Iniciar</span>
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => openEditWorkout(workout)}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setDeletingWorkout(workout)}
                    >
                      Excluir
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <WorkoutFormModal
        open={formOpen}
        workout={editingWorkout}
        onClose={() => setFormOpen(false)}
      />

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />

      <ConfirmDialog
        open={Boolean(deletingWorkout)}
        title="Excluir treino"
        description={
          <p>
            Tem certeza que deseja excluir o treino{' '}
            <strong>{deletingWorkout?.name}</strong>? O histórico de treinos concluídos
            não será alterado.
          </p>
        }
        confirmLabel="Excluir"
        onConfirm={() => void handleConfirmDeleteWorkout()}
        onCancel={() => setDeletingWorkout(null)}
      />

      <ConfirmDialog
        open={discardSessionOpen}
        title="Descartar treino em andamento"
        description={
          <p>
            O progresso de <strong>{activeSession?.workoutName}</strong> será apagado e
            não entrará no histórico.
          </p>
        }
        confirmLabel="Descartar"
        onConfirm={() => void handleDiscardSession()}
        onCancel={() => setDiscardSessionOpen(false)}
      />
    </div>
  );
}
