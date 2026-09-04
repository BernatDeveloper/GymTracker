import { createContext } from 'react'
import type { Routine } from '../types/routine'
import type { SideLog, WorkoutSession } from '../types/session'
import type { Exercise } from '../types/exercise'
import type { WorkoutStep } from '../lib/workoutPlan'

export interface CompleteSetInput {
  weight?: number
  reps?: number
  durationSeconds?: number
  rpe?: number
  /** Ejercicios de peso corporal (Fase 25.2): peso corporal usado en esta serie y lastre/asistencia. */
  bodyWeightUsed?: number
  extraLoad?: number
  /** Ejercicios unilaterales (Fase 38.2): sustituyen a los campos de arriba cuando están presentes. */
  left?: SideLog
  right?: SideLog
}

export interface RestState {
  startedAt: number
  endsAt: number
  totalSeconds: number
  /** Ejercicio y serie que dispararon este descanso, para registrar el descanso real en su SetLog. */
  order: number
  setNumber: number
}

export interface Celebration {
  exerciseId: string
}

export interface ActiveWorkoutContextValue {
  session: WorkoutSession | undefined
  routine: Routine | undefined
  plan: WorkoutStep[]
  currentStep: WorkoutStep | undefined
  completedCount: number
  rest: RestState | null
  /** Serie recién registrada que supera el récord cacheado del ejercicio, si la hay. */
  celebration: Celebration | null
  dismissCelebration: () => void
  startWorkout: (routine: Routine) => Promise<string>
  completeSet: (input: CompleteSetInput) => Promise<void>
  /** Registra una serie de calentamiento sugerida (Fase 11); no cuenta para el plan ni los PRs. */
  completeWarmupSet: (weight: number, reps: number, index: number) => Promise<void>
  /** Corta el descanso ya mismo, sin aviso sonoro (fue elección del usuario). */
  skipRest: () => void
  /** Ajusta el tiempo restante ±segundos (p. ej. los botones -15/+15). */
  adjustRest: (deltaSeconds: number) => void
  /** Salta a un preset (60/90/120/180s) desde ahora. */
  setRestPreset: (totalSeconds: number) => void
  finishWorkout: () => Promise<void>

  // Fase 10 (MEJORAS.md): control del entreno en vivo, sin salir de la sesión.
  /** Mueve el ejercicio en `order` una posición (solo si ni él ni el vecino tienen series aún). */
  moveExercise: (order: number, direction: -1 | 1) => Promise<void>
  /** Arrastre (Fase 21.1): aplica de una vez el nuevo orden de los `order` pendientes dados. */
  reorderExercises: (orderedIds: number[]) => Promise<void>
  /** Omite (o deshace omitir) el resto de un ejercicio; sus series ya hechas quedan en el historial. */
  setExerciseSkipped: (order: number, skipped: boolean) => Promise<void>
  /** Sustituye el ejercicio de un hueco por otro del catálogo, conservando el hueco. */
  substituteExercise: (order: number, newExerciseId: string, mode?: 'auto' | 'carry' | 'fresh') => Promise<void>
  /** Añade un ejercicio no previsto al final de la sesión. */
  addExercise: (exercise: Exercise) => Promise<void>
}

export const ActiveWorkoutContext = createContext<ActiveWorkoutContextValue | null>(null)
