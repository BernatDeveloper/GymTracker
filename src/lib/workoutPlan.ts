import { computeBlocks, type PlanShape } from './supersets'

/**
 * Forma mínima con la que se puede construir un plan de entreno. La satisfacen tanto
 * `RoutineExercise` (plan "de fábrica" de la rutina) como un `SessionExercise` de la Fase 10
 * ya con su propio snapshot de objetivos (una vez el entreno ha arrancado, el plan se
 * construye a partir de la sesión, no de la rutina, para poder divergir de ella en vivo).
 */
export interface PlannableExercise extends PlanShape {
  exerciseId: string
  targetSets: number
  targetReps?: number
  targetDurationSeconds?: number
  targetWeight?: number
  restSeconds: number
}

/** Un paso ejecutable del entreno: una serie concreta de un ejercicio concreto. */
export interface WorkoutStep {
  order: number /** RoutineExercise.order / SessionExercise.order */
  exerciseId: string
  setNumber: number
  targetSets: number
  targetReps?: number
  targetDurationSeconds?: number
  targetWeight?: number
  restSeconds: number
  /** true si esta serie cierra la ronda (dispara el descanso): siempre true fuera de superserie. */
  isRoundEnd: boolean
  /** cuántos ejercicios comparten esta ronda; > 1 implica superserie. */
  roundSize: number
}

function toStep(re: PlannableExercise, setNumber: number, isRoundEnd: boolean, roundSize: number): WorkoutStep {
  return {
    order: re.order,
    exerciseId: re.exerciseId,
    setNumber,
    targetSets: re.targetSets,
    targetReps: re.targetReps,
    targetDurationSeconds: re.targetDurationSeconds,
    targetWeight: re.targetWeight,
    restSeconds: re.restSeconds,
    isRoundEnd,
    roundSize,
  }
}

/**
 * Aplana los ejercicios (con sus superseries) en una secuencia lineal de series a registrar.
 * En una superserie, cada ronda intercala una serie de cada ejercicio del grupo (en su orden)
 * y solo la última cierra la ronda y dispara el descanso.
 */
export function buildWorkoutPlan(exercises: PlannableExercise[]): WorkoutStep[] {
  const blocks = computeBlocks(exercises)
  const steps: WorkoutStep[] = []

  for (const block of blocks) {
    if (block.type === 'single') {
      const re = block.item.exercise
      for (let setNumber = 1; setNumber <= re.targetSets; setNumber++) {
        steps.push(toStep(re, setNumber, true, 1))
      }
    } else {
      const maxSets = Math.max(...block.items.map((it) => it.exercise.targetSets))
      for (let setNumber = 1; setNumber <= maxSets; setNumber++) {
        const round = block.items.filter((it) => setNumber <= it.exercise.targetSets)
        round.forEach((it, k) => {
          steps.push(toStep(it.exercise, setNumber, k === round.length - 1, round.length))
        })
      }
    }
  }

  return steps
}
