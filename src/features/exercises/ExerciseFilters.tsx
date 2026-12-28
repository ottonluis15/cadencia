import { Search, X } from 'lucide-react';
import type { Exercise, HiddenCategories, MeasurementType } from '../../db/schema';
import {
  BODY_REGION_OPTIONS,
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from '../../i18n/mappings';
import { Button } from '../../components/Button';
import {
  collectDistinctOptions,
  EMPTY_EXERCISE_FILTERS,
  hasActiveFilters,
  type ExerciseFilterState,
} from './filterExercises';
import styles from './ExerciseFilters.module.css';

export interface ExerciseFiltersProps {
  filters: ExerciseFilterState;
  onChange: (next: ExerciseFilterState) => void;
  exercises: Exercise[];
  hiddenCategories?: HiddenCategories;
  idPrefix?: string;
}

export function ExerciseFilters({
  filters,
  onChange,
  exercises,
  hiddenCategories,
  idPrefix = 'ex-filter',
}: ExerciseFiltersProps) {
  const muscleOptions = collectDistinctOptions(
    MUSCLE_GROUP_OPTIONS,
    exercises.map((e) => e.muscleGroup),
    hiddenCategories?.muscleGroup,
  );
  const equipmentOptions = collectDistinctOptions(
    EQUIPMENT_OPTIONS,
    exercises.map((e) => e.equipment),
    hiddenCategories?.equipment,
  );
  const difficultyOptions = collectDistinctOptions(
    DIFFICULTY_OPTIONS,
    exercises.map((e) => e.difficulty),
    hiddenCategories?.difficulty,
  );
  const regionOptions = collectDistinctOptions(
    BODY_REGION_OPTIONS,
    exercises.map((e) => e.bodyRegion),
    hiddenCategories?.bodyRegion,
  );

  const active = hasActiveFilters(filters);

  return (
    <div className={styles.container}>
      <div className={styles.searchRow}>
        <label htmlFor={`${idPrefix}-search`} className="sr-only">
          Buscar exercício por nome
        </label>
        <div className={styles.searchWrapper}>
          <Search size={20} className={styles.searchIcon} aria-hidden="true" />
          <input
            id={`${idPrefix}-search`}
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Buscar por nome (português ou inglês)"
            className={styles.searchInput}
          />
        </div>
        {active ? (
          <Button
            variant="secondary"
            onClick={() => onChange(EMPTY_EXERCISE_FILTERS)}
            className={styles.clearBtn}
          >
            <X size={18} aria-hidden="true" />
            <span>Limpar filtros</span>
          </Button>
        ) : null}
      </div>

      <div className={styles.selectGrid}>
        <div className={styles.field}>
          <label htmlFor={`${idPrefix}-muscle`} className={styles.label}>
            Grupo muscular
          </label>
          <select
            id={`${idPrefix}-muscle`}
            value={filters.muscleGroup}
            onChange={(e) => onChange({ ...filters, muscleGroup: e.target.value })}
            className={styles.select}
          >
            <option value="">Todos</option>
            {muscleOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${idPrefix}-equipment`} className={styles.label}>
            Equipamento
          </label>
          <select
            id={`${idPrefix}-equipment`}
            value={filters.equipment}
            onChange={(e) => onChange({ ...filters, equipment: e.target.value })}
            className={styles.select}
          >
            <option value="">Todos</option>
            {equipmentOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${idPrefix}-difficulty`} className={styles.label}>
            Nível
          </label>
          <select
            id={`${idPrefix}-difficulty`}
            value={filters.difficulty}
            onChange={(e) => onChange({ ...filters, difficulty: e.target.value })}
            className={styles.select}
          >
            <option value="">Todos</option>
            {difficultyOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${idPrefix}-type`} className={styles.label}>
            Tipo
          </label>
          <select
            id={`${idPrefix}-type`}
            value={filters.measurementType}
            onChange={(e) =>
              onChange({
                ...filters,
                measurementType: e.target.value as '' | MeasurementType,
              })
            }
            className={styles.select}
          >
            <option value="">Todos</option>
            <option value="reps">Repetições</option>
            <option value="time">Tempo</option>
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${idPrefix}-region`} className={styles.label}>
            Região do corpo
          </label>
          <select
            id={`${idPrefix}-region`}
            value={filters.bodyRegion}
            onChange={(e) => onChange({ ...filters, bodyRegion: e.target.value })}
            className={styles.select}
          >
            <option value="">Todas</option>
            {regionOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
