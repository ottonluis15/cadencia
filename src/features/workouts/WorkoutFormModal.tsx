import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { createId, db } from '../../db/database';
import type { Exercise, Workout, WorkoutExerciseItem } from '../../db/schema';
import { DAY_SHORT_LABELS } from '../../utils/schedule';
import { ExerciseFormModal } from '../exercises/ExerciseFormModal';
import { ExerciseSearchModal } from './ExerciseSearchModal';
import styles from './WorkoutFormModal.module.css';

export interface WorkoutFormModalProps {
  open: boolean;
  workout?: Workout | null;
  onClose: () => void;
  onSaved?: (workout: Workout) => void;
}

function buildDefaultItem(exercise: Exercise): WorkoutExerciseItem {
  return {
    itemId: createId('itm'),
    exerciseId: exercise.id,
    sets: 3,
    reps: exercise.measurementType === 'reps' ? 12 : undefined,
    durationSec: exercise.measurementType === 'time' ? 30 : undefined,
    weightKg: null,
    restSec: 60,
  };
}

export function WorkoutFormModal({
  open,
  workout,
  onClose,
  onSaved,
}: WorkoutFormModalProps) {
  const formId = useId();
  const isEditing = Boolean(workout);
  const queriedExercises = useLiveQuery(() => db.exercises.orderBy('name').toArray());
  const allExercises = useMemo(() => queriedExercises ?? [], [queriedExercises]);

  const exerciseById = useMemo(
    () => new Map(allExercises.map((ex) => [ex.id, ex])),
    [allExercises],
  );

  const [name, setName] = useState('');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [items, setItems] = useState<WorkoutExerciseItem[]>([]);
  const [nameError, setNameError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [createExerciseOpen, setCreateExerciseOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (workout) {
      setName(workout.name);
      setDaysOfWeek([...workout.daysOfWeek]);
      setItems(workout.items.map((item) => ({ ...item })));
    } else {
      setName('');
      setDaysOfWeek([]);
      setItems([]);
    }
    setNameError('');
    setFormError('');
    setSaving(false);
    setSearchOpen(false);
    setCreateExerciseOpen(false);
  }, [open, workout]);

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  };

  const handleAddExercises = (selected: Exercise[]) => {
    setItems((prev) => [...prev, ...selected.map(buildDefaultItem)]);
  };

  const handleCreatedExercise = (exercise: Exercise) => {
    setItems((prev) => [...prev, buildDefaultItem(exercise)]);
  };

  const updateItem = (itemId: string, patch: Partial<WorkoutExerciseItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.itemId === itemId ? { ...item, ...patch } : item)),
    );
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.itemId !== itemId));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('Informe o nome do treino.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const now = Date.now();
      const sanitizedItems: WorkoutExerciseItem[] = items.map((item) => {
        const exercise = exerciseById.get(item.exerciseId);
        const isTime = exercise?.measurementType === 'time';
        return {
          ...item,
          sets: Math.max(1, Math.round(item.sets || 1)),
          reps: isTime ? undefined : Math.max(1, Math.round(item.reps || 12)),
          durationSec: isTime
            ? Math.max(1, Math.round(item.durationSec || 30))
            : undefined,
          weightKg:
            item.weightKg !== null &&
            item.weightKg !== undefined &&
            Number.isFinite(item.weightKg) &&
            item.weightKg >= 0
              ? item.weightKg
              : null,
          restSec: Math.max(0, Math.round(item.restSec ?? 60)),
        };
      });

      const record: Workout = workout
        ? {
            ...workout,
            name: trimmedName,
            daysOfWeek: [...daysOfWeek].sort(),
            items: sanitizedItems,
            updatedAt: now,
          }
        : {
            id: createId('wrk'),
            name: trimmedName,
            daysOfWeek: [...daysOfWeek].sort(),
            items: sanitizedItems,
            createdAt: now,
            updatedAt: now,
          };

      await db.workouts.put(record);
      onSaved?.(record);
      onClose();
    } catch {
      setFormError('Não foi possível salvar o treino. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={isEditing ? 'Editar treino' : 'Novo treino'}
        size="wide"
        footer={
          <div className={styles.footerRow}>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form={formId} disabled={saving}>
              Salvar treino
            </Button>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className={styles.form} noValidate>
          {formError ? (
            <p className={styles.errorBanner} role="alert">
              {formError}
            </p>
          ) : null}

          <div className={styles.field}>
            <label htmlFor={`${formId}-name`} className={styles.label}>
              Nome do treino *
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError('');
              }}
              placeholder="Ex.: Treino A — Membros superiores"
              className={styles.input}
            />
            {nameError ? (
              <span className={styles.fieldError} role="alert">
                {nameError}
              </span>
            ) : null}
          </div>

          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>Dias da semana</legend>
            <div className={styles.daysGrid}>
              {DAY_SHORT_LABELS.map((label, dayIndex) => {
                const checked = daysOfWeek.includes(dayIndex);
                return (
                  <label
                    key={label}
                    className={`${styles.dayToggle} ${
                      checked ? styles.dayToggleActive : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDay(dayIndex)}
                      className="sr-only"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
            <p className={styles.helperText}>
              Nenhum dia marcado faz o treino aparecer todos os dias.
            </p>
          </fieldset>

          <section className={styles.exercisesSection}>
            <h3 className={styles.sectionTitle}>Exercícios</h3>

            {items.length === 0 ? (
              <p className={styles.emptyExercises}>Nenhum exercício</p>
            ) : (
              <ul className={styles.itemList}>
                {items.map((item, index) => {
                  const exercise = exerciseById.get(item.exerciseId);
                  const isTime = exercise?.measurementType === 'time';
                  return (
                    <li key={item.itemId} className={styles.itemRow}>
                      <div className={styles.itemHeader}>
                        <div className={styles.itemTitleBlock}>
                          <span className={styles.itemName}>
                            {exercise?.name ?? 'Exercício removido'}
                          </span>
                          <span className={styles.itemSub}>
                            {isTime ? 'Por tempo' : 'Por repetições'}
                            {exercise ? ` · ${exercise.equipment}` : ''}
                          </span>
                        </div>
                        <div className={styles.itemActions}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => moveItem(index, -1)}
                            disabled={index === 0}
                            aria-label={`Mover ${exercise?.name ?? 'exercício'} para cima`}
                          >
                            <ArrowUp size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => moveItem(index, 1)}
                            disabled={index === items.length - 1}
                            aria-label={`Mover ${exercise?.name ?? 'exercício'} para baixo`}
                          >
                            <ArrowDown size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={`${styles.iconBtn} ${styles.iconDanger}`}
                            onClick={() => removeItem(item.itemId)}
                            aria-label={`Remover ${exercise?.name ?? 'exercício'}`}
                          >
                            <Trash2 size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className={styles.metricsGrid}>
                        <div className={styles.metricField}>
                          <label
                            htmlFor={`${item.itemId}-sets`}
                            className={styles.metricLabel}
                          >
                            Séries
                          </label>
                          <input
                            id={`${item.itemId}-sets`}
                            type="number"
                            min={1}
                            max={99}
                            value={item.sets}
                            onChange={(e) =>
                              updateItem(item.itemId, {
                                sets: Number(e.target.value),
                              })
                            }
                            className={styles.metricInput}
                          />
                        </div>

                        {isTime ? (
                          <div className={styles.metricField}>
                            <label
                              htmlFor={`${item.itemId}-duration`}
                              className={styles.metricLabel}
                            >
                              Tempo (s)
                            </label>
                            <input
                              id={`${item.itemId}-duration`}
                              type="number"
                              min={1}
                              max={3600}
                              value={item.durationSec ?? 30}
                              onChange={(e) =>
                                updateItem(item.itemId, {
                                  durationSec: Number(e.target.value),
                                })
                              }
                              className={styles.metricInput}
                            />
                          </div>
                        ) : (
                          <div className={styles.metricField}>
                            <label
                              htmlFor={`${item.itemId}-reps`}
                              className={styles.metricLabel}
                            >
                              Repetições
                            </label>
                            <input
                              id={`${item.itemId}-reps`}
                              type="number"
                              min={1}
                              max={999}
                              value={item.reps ?? 12}
                              onChange={(e) =>
                                updateItem(item.itemId, {
                                  reps: Number(e.target.value),
                                })
                              }
                              className={styles.metricInput}
                            />
                          </div>
                        )}

                        <div className={styles.metricField}>
                          <label
                            htmlFor={`${item.itemId}-weight`}
                            className={styles.metricLabel}
                          >
                            Carga (kg)
                          </label>
                          <input
                            id={`${item.itemId}-weight`}
                            type="number"
                            min={0}
                            step="0.5"
                            placeholder="Opcional"
                            value={item.weightKg ?? ''}
                            onChange={(e) =>
                              updateItem(item.itemId, {
                                weightKg:
                                  e.target.value === ''
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                            className={styles.metricInput}
                          />
                        </div>

                        <div className={styles.metricField}>
                          <label
                            htmlFor={`${item.itemId}-rest`}
                            className={styles.metricLabel}
                          >
                            Descanso (s)
                          </label>
                          <input
                            id={`${item.itemId}-rest`}
                            type="number"
                            min={0}
                            max={600}
                            value={item.restSec}
                            onChange={(e) =>
                              updateItem(item.itemId, {
                                restSec: Number(e.target.value),
                              })
                            }
                            className={styles.metricInput}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className={styles.addRow}>
              <Button variant="secondary" onClick={() => setSearchOpen(true)}>
                <Search size={18} aria-hidden="true" />
                <span>Buscar exercícios</span>
              </Button>
              <Button variant="secondary" onClick={() => setCreateExerciseOpen(true)}>
                <Plus size={18} aria-hidden="true" />
                <span>Criar exercício</span>
              </Button>
            </div>
          </section>
        </form>
      </Modal>

      <ExerciseSearchModal
        open={searchOpen}
        exercises={allExercises}
        onClose={() => setSearchOpen(false)}
        onAddSelected={handleAddExercises}
      />

      <ExerciseFormModal
        open={createExerciseOpen}
        onClose={() => setCreateExerciseOpen(false)}
        onSaved={handleCreatedExercise}
      />
    </>
  );
}
