import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import {
  countWorkoutsUsingExercise,
  createId,
  db,
  deleteExerciseCascade,
  normalizeHiddenCategories,
} from '../../db/database';
import type { Exercise, MeasurementType } from '../../db/schema';
import {
  BODY_REGION_OPTIONS,
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from '../../i18n/mappings';
import { parseYouTubeUrl } from '../../utils/youtube';
import styles from './ExerciseFormModal.module.css';

export interface ExerciseFormModalProps {
  open: boolean;
  exercise?: Exercise | null;
  onClose: () => void;
  onSaved?: (exercise: Exercise) => void;
  onDeleted?: (exerciseId: string) => void;
}

export function ExerciseFormModal({
  open,
  exercise,
  onClose,
  onSaved,
  onDeleted,
}: ExerciseFormModalProps) {
  const isEditing = Boolean(exercise);
  const formId = useId();
  const profile = useLiveQuery(() => db.profile.get('user'));
  const hiddenCategories = useMemo(
    () => normalizeHiddenCategories(profile?.hiddenCategories),
    [profile?.hiddenCategories],
  );

  const [name, setName] = useState('');
  const [measurementType, setMeasurementType] = useState<MeasurementType>('reps');
  const [muscleGroup, setMuscleGroup] = useState('');
  const [equipment, setEquipment] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [bodyRegion, setBodyRegion] = useState('');
  const [notes, setNotes] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [explanationVideoUrl, setExplanationVideoUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [usageCount, setUsageCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    if (exercise) {
      setName(exercise.name);
      setMeasurementType(exercise.measurementType);
      setMuscleGroup(exercise.muscleGroup);
      setEquipment(exercise.equipment);
      setDifficulty(exercise.difficulty ?? '');
      setBodyRegion(exercise.bodyRegion ?? '');
      setNotes(exercise.notes ?? '');
      setDemoVideoUrl(exercise.demoVideoUrl ?? '');
      setExplanationVideoUrl(exercise.explanationVideoUrl ?? '');
    } else {
      setName('');
      setMeasurementType('reps');
      setMuscleGroup('');
      setEquipment('');
      setDifficulty('');
      setBodyRegion('');
      setNotes('');
      setDemoVideoUrl('');
      setExplanationVideoUrl('');
    }
    setErrors({});
    setSaving(false);
    setConfirmDeleteOpen(false);
  }, [open, exercise]);

  const buildOptions = (
    baseOptions: string[],
    hiddenList: string[],
    currentValue: string,
    fallbackIfEmpty: boolean,
  ): string[] => {
    const hiddenSet = new Set(hiddenList);
    let filteredOpts = baseOptions.filter(
      (opt) => !hiddenSet.has(opt) || opt === currentValue,
    );
    if (fallbackIfEmpty && filteredOpts.length === 0) {
      filteredOpts = [...baseOptions];
    }
    if (currentValue && !filteredOpts.includes(currentValue)) {
      return [currentValue, ...filteredOpts];
    }
    return filteredOpts;
  };

  const muscleOptions = buildOptions(
    MUSCLE_GROUP_OPTIONS,
    hiddenCategories.muscleGroup,
    muscleGroup,
    true,
  );
  const equipmentOptions = buildOptions(
    EQUIPMENT_OPTIONS,
    hiddenCategories.equipment,
    equipment,
    true,
  );
  const difficultyOptions = buildOptions(
    DIFFICULTY_OPTIONS,
    hiddenCategories.difficulty,
    difficulty,
    false,
  );
  const regionOptions = buildOptions(
    BODY_REGION_OPTIONS,
    hiddenCategories.bodyRegion,
    bodyRegion,
    false,
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = 'Informe o nome do exercício.';
    }
    if (!muscleGroup) {
      nextErrors.muscleGroup = 'Selecione o grupo muscular.';
    }
    if (!equipment) {
      nextErrors.equipment = 'Selecione o equipamento.';
    }

    const demoParsed = parseYouTubeUrl(demoVideoUrl);
    if (!demoParsed.valid) {
      nextErrors.demoVideoUrl = demoParsed.error ?? 'Link inválido.';
    }

    const explanationParsed = parseYouTubeUrl(explanationVideoUrl);
    if (!explanationParsed.valid) {
      nextErrors.explanationVideoUrl = explanationParsed.error ?? 'Link inválido.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const record: Exercise = exercise
        ? {
            ...exercise,
            name: trimmedName,
            measurementType,
            muscleGroup,
            equipment,
            difficulty: difficulty || undefined,
            bodyRegion: bodyRegion || undefined,
            notes: notes.trim() || undefined,
            demoVideoUrl: demoParsed.canonicalUrl ?? undefined,
            explanationVideoUrl: explanationParsed.canonicalUrl ?? undefined,
            userEdited: true,
            updatedAt: now,
          }
        : {
            id: createId('usr'),
            name: trimmedName,
            measurementType,
            muscleGroup,
            equipment,
            difficulty: difficulty || undefined,
            bodyRegion: bodyRegion || undefined,
            notes: notes.trim() || undefined,
            demoVideoUrl: demoParsed.canonicalUrl ?? undefined,
            explanationVideoUrl: explanationParsed.canonicalUrl ?? undefined,
            source: 'user',
            userEdited: true,
            createdAt: now,
            updatedAt: now,
          };

      await db.exercises.put(record);
      onSaved?.(record);
      onClose();
    } catch {
      setErrors({ form: 'Não foi possível salvar o exercício. Tente novamente.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRequestDelete = async () => {
    if (!exercise) return;
    const count = await countWorkoutsUsingExercise(exercise.id);
    setUsageCount(count);
    setConfirmDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!exercise) return;
    await deleteExerciseCascade(exercise.id);
    setConfirmDeleteOpen(false);
    onDeleted?.(exercise.id);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={isEditing ? 'Editar exercício' : 'Criar exercício'}
        footer={
          <div className={styles.footerRow}>
            {isEditing ? (
              <Button variant="danger" onClick={() => void handleRequestDelete()}>
                Excluir
              </Button>
            ) : (
              <span />
            )}
            <div className={styles.footerRight}>
              <Button variant="secondary" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                type="submit"
                form={formId}
                disabled={saving}
              >
                Salvar exercício
              </Button>
            </div>
          </div>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className={styles.form} noValidate>
          {errors.form ? (
            <p className={styles.errorBanner} role="alert">
              {errors.form}
            </p>
          ) : null}

          <div className={styles.field}>
            <label htmlFor={`${formId}-name`} className={styles.label}>
              Nome *
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: '' }));
              }}
              className={styles.input}
              placeholder="Ex.: Agachamento livre"
            />
            {errors.name ? (
              <span className={styles.fieldError} role="alert">
                {errors.name}
              </span>
            ) : null}
          </div>

          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>Método de medição *</legend>
            <div className={styles.segmented}>
              <label
                className={`${styles.segmentOption} ${
                  measurementType === 'reps' ? styles.segmentActive : ''
                }`}
              >
                <input
                  type="radio"
                  name={`${formId}-measurement`}
                  value="reps"
                  checked={measurementType === 'reps'}
                  onChange={() => setMeasurementType('reps')}
                  className="sr-only"
                />
                Repetições
              </label>
              <label
                className={`${styles.segmentOption} ${
                  measurementType === 'time' ? styles.segmentActive : ''
                }`}
              >
                <input
                  type="radio"
                  name={`${formId}-measurement`}
                  value="time"
                  checked={measurementType === 'time'}
                  onChange={() => setMeasurementType('time')}
                  className="sr-only"
                />
                Tempo
              </label>
            </div>
          </fieldset>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor={`${formId}-muscle`} className={styles.label}>
                Grupo muscular *
              </label>
              <select
                id={`${formId}-muscle`}
                required
                value={muscleGroup}
                onChange={(e) => {
                  setMuscleGroup(e.target.value);
                  setErrors((prev) => ({ ...prev, muscleGroup: '' }));
                }}
                className={styles.select}
              >
                <option value="">Selecione</option>
                {muscleOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.muscleGroup ? (
                <span className={styles.fieldError} role="alert">
                  {errors.muscleGroup}
                </span>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={`${formId}-equipment`} className={styles.label}>
                Equipamento *
              </label>
              <select
                id={`${formId}-equipment`}
                required
                value={equipment}
                onChange={(e) => {
                  setEquipment(e.target.value);
                  setErrors((prev) => ({ ...prev, equipment: '' }));
                }}
                className={styles.select}
              >
                <option value="">Selecione</option>
                {equipmentOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.equipment ? (
                <span className={styles.fieldError} role="alert">
                  {errors.equipment}
                </span>
              ) : null}
            </div>
          </div>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor={`${formId}-difficulty`} className={styles.label}>
                Nível de dificuldade
              </label>
              <select
                id={`${formId}-difficulty`}
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className={styles.select}
              >
                <option value="">Não informado</option>
                {difficultyOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${formId}-region`} className={styles.label}>
                Região do corpo
              </label>
              <select
                id={`${formId}-region`}
                value={bodyRegion}
                onChange={(e) => setBodyRegion(e.target.value)}
                className={styles.select}
              >
                <option value="">Não informada</option>
                {regionOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor={`${formId}-notes`} className={styles.label}>
              Observações
            </label>
            <textarea
              id={`${formId}-notes`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className={styles.textarea}
            />
            <span className={styles.helperText}>
              Dicas de execução, ajustes do aparelho, cuidados.
            </span>
          </div>

          <div className={styles.field}>
            <label htmlFor={`${formId}-demo`} className={styles.label}>
              Link de demonstração (YouTube)
            </label>
            <input
              id={`${formId}-demo`}
              type="url"
              value={demoVideoUrl}
              onChange={(e) => {
                setDemoVideoUrl(e.target.value);
                setErrors((prev) => ({ ...prev, demoVideoUrl: '' }));
              }}
              className={styles.input}
              placeholder="https://youtu.be/..."
            />
            {errors.demoVideoUrl ? (
              <span className={styles.fieldError} role="alert">
                {errors.demoVideoUrl}
              </span>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor={`${formId}-explanation`} className={styles.label}>
              Link de explicação (YouTube)
            </label>
            <input
              id={`${formId}-explanation`}
              type="url"
              value={explanationVideoUrl}
              onChange={(e) => {
                setExplanationVideoUrl(e.target.value);
                setErrors((prev) => ({ ...prev, explanationVideoUrl: '' }));
              }}
              className={styles.input}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            {errors.explanationVideoUrl ? (
              <span className={styles.fieldError} role="alert">
                {errors.explanationVideoUrl}
              </span>
            ) : null}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Excluir exercício"
        description={
          usageCount > 0 ? (
            <p>
              Este exercício é usado em{' '}
              <strong>
                {usageCount} {usageCount === 1 ? 'treino' : 'treinos'}
              </strong>
              . Excluir remove o exercício desses treinos, mas não altera o histórico de
              treinos concluídos.
            </p>
          ) : (
            <p>
              Tem certeza que deseja excluir este exercício? O histórico de treinos
              concluídos não será alterado.
            </p>
          )
        }
        confirmLabel="Excluir"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
