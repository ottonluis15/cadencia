import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Check, Plus } from 'lucide-react';
import { Button } from '../../components/Button';
import { EquipmentIcon } from '../../components/EquipmentIcon';
import { Modal } from '../../components/Modal';
import { db, normalizeHiddenCategories } from '../../db/database';
import type { Exercise } from '../../db/schema';
import { ExerciseFilters } from '../exercises/ExerciseFilters';
import {
  EMPTY_EXERCISE_FILTERS,
  filterExercises,
  filterVisibleExercises,
  type ExerciseFilterState,
} from '../exercises/filterExercises';
import styles from './ExerciseSearchModal.module.css';

export interface ExerciseSearchModalProps {
  open: boolean;
  exercises: Exercise[];
  onClose: () => void;
  onAddSelected: (selected: Exercise[]) => void;
}

export function ExerciseSearchModal({
  open,
  exercises,
  onClose,
  onAddSelected,
}: ExerciseSearchModalProps) {
  const profile = useLiveQuery(() => db.profile.get('user'));
  const [filters, setFilters] = useState<ExerciseFilterState>(EMPTY_EXERCISE_FILTERS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const listParentRef = useRef<HTMLDivElement>(null);

  const hiddenCategories = useMemo(
    () => normalizeHiddenCategories(profile?.hiddenCategories),
    [profile?.hiddenCategories],
  );

  const visibleExercises = useMemo(
    () => filterVisibleExercises(exercises, hiddenCategories),
    [exercises, hiddenCategories],
  );

  const hiddenCount = exercises.length - visibleExercises.length;

  useEffect(() => {
    if (open) {
      setFilters(EMPTY_EXERCISE_FILTERS);
      setSelectedIds(new Set());
    }
  }, [open]);

  const filtered = useMemo(
    () => filterExercises(visibleExercises, filters),
    [visibleExercises, filters],
  );

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 68,
    overscan: 8,
  });

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAdd = () => {
    const picked = exercises.filter((ex) => selectedIds.has(ex.id));
    onAddSelected(picked);
    onClose();
  };

  const count = selectedIds.size;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buscar exercícios"
      subtitle="A seleção é mantida ao alterar a busca ou os filtros."
      size="wide"
      bodyNoPadding
      footer={
        <div className={styles.footerRow}>
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button variant="primary" onClick={handleAdd} disabled={count === 0}>
            <Plus size={18} aria-hidden="true" />
            <span>Adicionar selecionados ({count})</span>
          </Button>
        </div>
      }
    >
      <div className={styles.filterArea}>
        <ExerciseFilters
          filters={filters}
          onChange={setFilters}
          exercises={visibleExercises}
          hiddenCategories={hiddenCategories}
          idPrefix="workout-search"
        />
        <p className={styles.counter} aria-live="polite">
          <strong className="tabular">{filtered.length}</strong>{' '}
          {filtered.length === 1 ? 'exercício encontrado' : 'exercícios encontrados'}
          {hiddenCount > 0 ? (
            <>
              {' '}
              (<span className="tabular">{hiddenCount}</span>{' '}
              {hiddenCount === 1
                ? 'oculto nas configurações'
                : 'ocultos nas configurações'}
              )
            </>
          ) : null}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <p>Nenhum exercício encontrado para os filtros atuais.</p>
          {exercises.length === 0 ? (
            <p className={styles.emptyHint}>
              Volte e crie um exercício manualmente ou importe a planilha na aba
              Exercícios.
            </p>
          ) : null}
        </div>
      ) : (
        <div ref={listParentRef} className={styles.listArea} role="list">
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const exercise = filtered[virtualRow.index];
              const isSelected = selectedIds.has(exercise.id);
              const typeLabel =
                exercise.measurementType === 'time' ? 'Tempo' : 'Repetições';
              return (
                <div
                  key={exercise.id}
                  role="listitem"
                  ref={virtualizer.measureElement}
                  data-index={virtualRow.index}
                  className={`${styles.row} ${isSelected ? styles.rowSelected : ''}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <label className={styles.rowLabel}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleId(exercise.id)}
                      className="sr-only"
                    />
                    <span
                      className={`${styles.checkboxBox} ${
                        isSelected ? styles.checkboxChecked : ''
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected ? <Check size={16} strokeWidth={3} /> : null}
                    </span>
                    <EquipmentIcon
                      equipment={exercise.equipment}
                      size={22}
                      className={styles.icon}
                    />
                    <span className={styles.textBlock}>
                      <span className={styles.name}>{exercise.name}</span>
                      <span className={styles.meta}>
                        {exercise.muscleGroup} · {exercise.equipment} · {typeLabel}
                      </span>
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
}
