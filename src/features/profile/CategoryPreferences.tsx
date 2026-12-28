import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { Button } from '../../components/Button';
import { EquipmentIcon } from '../../components/EquipmentIcon';
import { EMPTY_HIDDEN_CATEGORIES } from '../../db/database';
import type { CategoryGroupKey, Exercise, HiddenCategories } from '../../db/schema';
import {
  BODY_REGION_OPTIONS,
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from '../../i18n/mappings';
import {
  collectDistinctOptions,
  countHiddenCategories,
} from '../exercises/filterExercises';
import styles from './CategoryPreferences.module.css';

interface GroupConfig {
  key: CategoryGroupKey;
  label: string;
  options: string[];
  showEquipmentIcon?: boolean;
}

export interface CategoryPreferencesProps {
  hiddenCategories: HiddenCategories;
  exercises: Exercise[];
  onChange: (next: HiddenCategories) => void;
}

export function CategoryPreferences({
  hiddenCategories,
  exercises,
  onChange,
}: CategoryPreferencesProps) {
  const [openGroup, setOpenGroup] = useState<CategoryGroupKey | null>(null);

  const groups = useMemo<GroupConfig[]>(
    () => [
      {
        key: 'equipment',
        label: 'Equipamento',
        options: collectDistinctOptions(
          EQUIPMENT_OPTIONS,
          exercises.map((e) => e.equipment),
        ),
        showEquipmentIcon: true,
      },
      {
        key: 'muscleGroup',
        label: 'Grupo muscular',
        options: collectDistinctOptions(
          MUSCLE_GROUP_OPTIONS,
          exercises.map((e) => e.muscleGroup),
        ),
      },
      {
        key: 'difficulty',
        label: 'Nível de dificuldade',
        options: collectDistinctOptions(
          DIFFICULTY_OPTIONS,
          exercises.map((e) => e.difficulty),
        ),
      },
      {
        key: 'bodyRegion',
        label: 'Região do corpo',
        options: collectDistinctOptions(
          BODY_REGION_OPTIONS,
          exercises.map((e) => e.bodyRegion),
        ),
      },
    ],
    [exercises],
  );

  const totalHidden = countHiddenCategories(hiddenCategories);

  const toggleItem = (key: CategoryGroupKey, value: string) => {
    const current = new Set(hiddenCategories[key]);
    if (current.has(value)) {
      current.delete(value);
    } else {
      current.add(value);
    }
    onChange({
      ...hiddenCategories,
      [key]: Array.from(current),
    });
  };

  const selectAll = (key: CategoryGroupKey) => {
    onChange({
      ...hiddenCategories,
      [key]: [],
    });
  };

  const deselectAll = (key: CategoryGroupKey, options: string[]) => {
    onChange({
      ...hiddenCategories,
      [key]: [...options],
    });
  };

  return (
    <div className={styles.container}>
      {totalHidden > 0 ? (
        <div className={styles.restoreRow}>
          <span className={styles.restoreInfo}>
            <strong className="tabular">{totalHidden}</strong>{' '}
            {totalHidden === 1 ? 'categoria oculta' : 'categorias ocultas'}
          </span>
          <Button
            variant="secondary"
            onClick={() => onChange(EMPTY_HIDDEN_CATEGORIES)}
          >
            <RotateCcw size={18} aria-hidden="true" />
            <span>Restaurar todas</span>
          </Button>
        </div>
      ) : null}

      <div className={styles.accordion}>
        {groups.map((group) => {
          const isOpen = openGroup === group.key;
          const hiddenSet = new Set(hiddenCategories[group.key]);
          const activeCount = group.options.filter((opt) => !hiddenSet.has(opt)).length;
          const allSelected = activeCount === group.options.length;
          const panelId = `cat-pref-panel-${group.key}`;

          return (
            <div key={group.key} className={styles.group}>
              <button
                type="button"
                className={styles.groupTrigger}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenGroup(isOpen ? null : group.key)}
              >
                <span className={styles.groupTitle}>{group.label}</span>
                <span className={styles.groupRight}>
                  <span className={`${styles.groupCount} tabular`}>
                    {allSelected
                      ? 'Todos selecionados'
                      : `${activeCount} de ${group.options.length} selecionados`}
                  </span>
                  {isOpen ? (
                    <ChevronUp size={20} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={20} aria-hidden="true" />
                  )}
                </span>
              </button>

              {isOpen ? (
                <div id={panelId} className={styles.groupPanel}>
                  <div className={styles.bulkActions}>
                    <button
                      type="button"
                      className={styles.textBtn}
                      disabled={allSelected}
                      onClick={() => selectAll(group.key)}
                    >
                      Selecionar todos
                    </button>
                    <button
                      type="button"
                      className={styles.textBtn}
                      disabled={activeCount === 0}
                      onClick={() => deselectAll(group.key, group.options)}
                    >
                      Desmarcar todos
                    </button>
                  </div>

                  <div className={styles.optionsGrid}>
                    {group.options.map((option) => {
                      const checked = !hiddenSet.has(option);
                      return (
                        <label
                          key={option}
                          className={`${styles.optionLabel} ${
                            checked ? '' : styles.optionUnchecked
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleItem(group.key, option)}
                            className="sr-only"
                          />
                          <span
                            className={`${styles.checkboxBox} ${
                              checked ? styles.checkboxChecked : ''
                            }`}
                            aria-hidden="true"
                          >
                            {checked ? <Check size={15} strokeWidth={3} /> : null}
                          </span>
                          {group.showEquipmentIcon ? (
                            <EquipmentIcon
                              equipment={option}
                              size={20}
                              className={styles.equipmentIcon}
                            />
                          ) : null}
                          <span className={styles.optionText}>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
