import type { ExerciseKind, MuscleGroup } from '../types/exercise'

export const MUSCLE_GROUPS: { value: MuscleGroup; label: string }[] = [
  { value: 'pecho', label: 'Pecho' },
  { value: 'espalda', label: 'Espalda' },
  { value: 'pierna', label: 'Pierna' },
  { value: 'hombro', label: 'Hombro' },
  { value: 'biceps', label: 'Bíceps' },
  { value: 'triceps', label: 'Tríceps' },
  { value: 'core', label: 'Core' },
  { value: 'gluteo', label: 'Glúteo' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'otro', label: 'Otro' },
]

export const MUSCLE_GROUP_LABELS = Object.fromEntries(
  MUSCLE_GROUPS.map((g) => [g.value, g.label]),
) as Record<MuscleGroup, string>

export const EXERCISE_KINDS: { value: ExerciseKind; label: string }[] = [
  { value: 'reps', label: 'Repeticiones' },
  { value: 'time', label: 'Tiempo' },
]

export const EXERCISE_KIND_LABELS = Object.fromEntries(
  EXERCISE_KINDS.map((k) => [k.value, k.label]),
) as Record<ExerciseKind, string>
