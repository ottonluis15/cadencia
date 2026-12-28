import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useVirtualizer } from '@tanstack/react-virtual';
import { FileSpreadsheet, Pencil, Plus } from 'lucide-react';
import { Button } from '../../components/Button';
import { EquipmentIcon } from '../../components/EquipmentIcon';
import { db, normalizeHiddenCategories } from '../../db/database';
import type { Exercise } from '../../db/schema';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { ExerciseFilters } from './ExerciseFilters';
import { ExerciseFormModal } from './ExerciseFormModal';
import {
  EMPTY_EXERCISE_FILTERS,
  filterExercises,
  filterVisibleExercises,
  hasActiveFilters,
  type ExerciseFilterState,
} from './filterExercises';
import { ImportModal } from './ImportModal';
import styles from './ExercisesPage.module.css';

export function ExercisesPage() {
  const allExercises = useLiveQuery(() => db.exercises.orderBy('name').toArray());
  const profile = useLiveQuery(() => db.profile.get('user'));
  const [filters, setFilters] = useState<ExerciseFilterState>(EMPTY_EXERCISE_FILTERS);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const listParentRef = useRef<HTMLDivElement>(null);

  const hiddenCategories = useMemo(
    () => normalizeHiddenCategories(profile?.hiddenCategories),
    [profile?.hiddenCategories],
  );

  const visibleExercises = useMemo(() => {
    if (!allExercises) return [];
    return filterVisibleExercises(allExercises, hiddenCategories);
  }, [allExercises, hiddenCategories]);

  const hiddenCount = (allExercises?.length ?? 0) - visibleExercises.length;

  const filtered = useMemo(() => {
    return filterExercises(visibleExercises, filters);
  }, [visibleExercises, filters]);

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 74,
    overscan: 10,
  });

  const openCreate = () => {
    setEditingExercise(null);
    setFormOpen(true);
  };

  const openEdit = (exercise: Exercise) => {
    setSelectedExercise(null);
    setEditingExercise(exercise);
    setFormOpen(true);
  };

  const loading = allExercises === undefined;
  const totalCount = allExercises?.length ?? 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Exercícios</h1>
        <div className={styles.headerActions}>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet size={18} aria-hidden="true" />
            <span>Importar planilha</span>
          </Button>
          <Button variant="primary" onClick={openCreate}>
            <Plus size={18} aria-hidden="true" />
            <span>Criar exercício</span>
          </Button>
        </div>
      </header>

      {loading ? (
        <p className={styles.stateMessage} role="status">
          Carregando exercícios...
        </p>
      ) : totalCount === 0 ? (
        <section className={styles.emptyState}>
          <h2>Sua biblioteca está vazia</h2>
          <p>
            Importe a planilha de exercícios para adicionar mais de 3.000 opções de uma só
            vez, ou cadastre seus próprios exercícios manualmente.
          </p>
          <div className={styles.emptyActions}>
            <Button variant="primary" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet size={18} aria-hidden="true" />
              <span>Importar planilha</span>
            </Button>
            <Button variant="secondary" onClick={openCreate}>
              <Plus size={18} aria-hidden="true" />
              <span>Criar exercício</span>
            </Button>
          </div>
        </section>
      ) : visibleExercises.length === 0 ? (
        <section className={styles.emptyState}>
          <h2>Todos os exercícios estão ocultos</h2>
          <p>
            Os {hiddenCount}{' '}
            {hiddenCount === 1 ? 'exercício da biblioteca está' : 'exercícios da biblioteca estão'}{' '}
            ocultos pelas categorias desmarcadas nas configurações do Perfil.
          </p>
          <div className={styles.emptyActions}>
            <Link to="/perfil" className={styles.adjustBtn}>
              Ajustar categorias
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className={styles.filtersSection} aria-label="Filtros de exercícios">
            <ExerciseFilters
              filters={filters}
              onChange={setFilters}
              exercises={visibleExercises}
              hiddenCategories={hiddenCategories}
              idPrefix="exercises-page"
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
                    : 'ocultos nas configurações'}{' '}
                  ·{' '}
                  <Link to="/perfil" className={styles.counterLink}>
                    Ajustar
                  </Link>
                  )
                </>
              ) : null}
            </p>
          </section>

          {filtered.length === 0 ? (
            <section className={styles.emptyState}>
              <h2>Nenhum exercício corresponde aos filtros</h2>
              <p>Tente mudar o termo buscado ou limpar os filtros ativos.</p>
              {hasActiveFilters(filters) ? (
                <div className={styles.emptyActions}>
                  <Button
                    variant="secondary"
                    onClick={() => setFilters(EMPTY_EXERCISE_FILTERS)}
                  >
                    Limpar filtros
                  </Button>
                </div>
              ) : null}
            </section>
          ) : (
            <div ref={listParentRef} className={styles.virtualContainer} role="list">
              <div
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  width: '100%',
                  position: 'relative',
                }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const exercise = filtered[virtualRow.index];
                  const typeLabel =
                    exercise.measurementType === 'time' ? 'Tempo' : 'Repetições';
                  return (
                    <div
                      key={exercise.id}
                      role="listitem"
                      ref={virtualizer.measureElement}
                      data-index={virtualRow.index}
                      className={styles.row}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                    >
                      <button
                        type="button"
                        className={styles.rowMain}
                        onClick={() => setSelectedExercise(exercise)}
                      >
                        <EquipmentIcon
                          equipment={exercise.equipment}
                          size={24}
                          className={styles.equipmentIcon}
                        />
                        <span className={styles.rowText}>
                          <span className={styles.rowName}>{exercise.name}</span>
                          <span className={styles.rowMeta}>
                            {exercise.muscleGroup} · {exercise.equipment} · {typeLabel}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        className={styles.editBtn}
                        onClick={() => openEdit(exercise)}
                        aria-label="Editar"
                      >
                        <Pencil size={20} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
        onEdit={openEdit}
      />

      <ExerciseFormModal
        open={formOpen}
        exercise={editingExercise}
        onClose={() => setFormOpen(false)}
      />

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
