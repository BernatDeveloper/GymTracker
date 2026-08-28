import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  addSessionExercise,
  addSessionPr,
  applySetToRecords,
  db,
  finishWorkoutSession,
  logSet,
  moveSessionExercise,
  recalculateRecordsForSession,
  recordRestSeconds,
  reorderSessionExercises,
  setSessionExerciseSkipped,
  setSessionUnlockedAchievements,
  startWorkoutSession,
  substituteSessionExercise,
  unlockNewAchievements,
} from '../db/db'
import { useActiveSession } from '../hooks/useActiveSession'
import { useRoutine } from '../hooks/useRoutine'
import { useSettings } from '../hooks/useSettings'
import { buildWorkoutPlan, type PlannableExercise } from '../lib/workoutPlan'
import { playRestEndSound, primeAudio } from '../lib/sound'
import { notifyRestEnd } from '../lib/notifications'
import { ActiveWorkoutContext, type Celebration, type CompleteSetInput, type RestState } from './active-workout-context'
import type { Routine } from '../types/routine'
import type { SessionExercise, SetLog } from '../types/session'
import type { Exercise } from '../types/exercise'

const CELEBRATION_DURATION_MS = 2600

function hasTargets(exercise: SessionExercise): exercise is SessionExercise & PlannableExercise {
  return exercise.targetSets !== undefined && exercise.restSeconds !== undefined
}

export function ActiveWorkoutProvider({ children }: { children: ReactNode }) {
  const session = useActiveSession()
  const routine = useRoutine(session?.routineId)
  const settings = useSettings()
  const [rest, setRest] = useState<RestState | null>(null)
  const [celebration, setCelebration] = useState<Celebration | null>(null)

  // El plan en vivo se construye desde el snapshot de la SESIÓN (no de la rutina), para poder
  // reordenar/omitir/sustituir/añadir ejercicios sin tocar la plantilla. Las sesiones creadas
  // antes de la Fase 10 no tienen ese snapshot: para esas, se recae en el plan de la rutina.
  const isModernSession = session ? session.exercises.length === 0 || session.exercises.some(hasTargets) : false

  const plan = useMemo(() => {
    if (!session) return []
    if (isModernSession) {
      const planExercises = session.exercises.filter(
        (e): e is SessionExercise & PlannableExercise => hasTargets(e) && !e.skipped,
      )
      return buildWorkoutPlan(planExercises)
    }
    return routine ? buildWorkoutPlan(routine.exercises) : []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, routine, isModernSession])

  const completedCount = useMemo(() => {
    if (!session) return 0
    const relevant = isModernSession ? session.exercises.filter((e) => !e.skipped) : session.exercises
    // Las series de calentamiento (Fase 11) no son pasos del plan: no deben desplazar el
    // puntero de la serie actual.
    return relevant.reduce((sum, exercise) => sum + exercise.sets.filter((s) => !s.warmup).length, 0)
  }, [session, isModernSession])

  const currentStep = plan[completedCount]

  // Si cambia la sesión activa (nueva o ninguna), se descarta cualquier descanso pendiente.
  useEffect(() => {
    setRest(null)
    setCelebration(null)
  }, [session?.id])

  // Vive en el raíz de la app (no solo en la pantalla de entreno) para que el aviso suene
  // aunque el usuario haya navegado a otra pestaña de la app mientras descansa.
  useEffect(() => {
    if (!rest) return
    const interval = setInterval(() => {
      if (Date.now() >= rest.endsAt) {
        void endRest(rest, true)
      }
    }, 500)
    return () => clearInterval(interval)
    // `endRest` solo usa `session.id`, estable durante todo el descanso (se cancela en cuanto
    // cambia la sesión activa); omitirlo evita reiniciar el intervalo en cada renderizado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rest])

  useEffect(() => {
    if (!celebration) return
    const timeout = setTimeout(() => setCelebration(null), CELEBRATION_DURATION_MS)
    return () => clearTimeout(timeout)
  }, [celebration])

  async function endRest(current: RestState, alert: boolean) {
    if (!session) return
    const actualSeconds = Math.max(0, Math.round((Date.now() - current.startedAt) / 1000))
    await recordRestSeconds(session.id, current.order, current.setNumber, actualSeconds)
    setRest(null)
    if (alert) {
      playRestEndSound()
      navigator.vibrate?.([200, 100, 200])
      notifyRestEnd(settings)
    }
  }

  async function startWorkout(routine: Routine) {
    const created = await startWorkoutSession(routine)
    return created.id
  }

  async function completeSet(input: CompleteSetInput) {
    if (!session || !currentStep) return
    primeAudio()

    const setLog: SetLog = { setNumber: currentStep.setNumber, completed: true, ...input }
    const exercise = await db.exercises.get(currentStep.exerciseId)

    await logSet(session.id, currentStep.order, setLog)
    const brokeRecord = exercise ? await applySetToRecords(currentStep.exerciseId, setLog, exercise.kind) : false

    if (brokeRecord) {
      setCelebration({ exerciseId: currentStep.exerciseId })
      navigator.vibrate?.([80, 40, 80, 40, 160])
      await addSessionPr(session.id, currentStep.exerciseId)
    }

    if (currentStep.isRoundEnd && currentStep.restSeconds > 0) {
      const startedAt = Date.now()
      setRest({
        startedAt,
        endsAt: startedAt + currentStep.restSeconds * 1000,
        totalSeconds: currentStep.restSeconds,
        order: currentStep.order,
        setNumber: currentStep.setNumber,
      })
    } else {
      setRest(null)
    }
  }

  /**
   * Registra una serie de calentamiento sugerida (Fase 11): no toca el descanso, no comprueba
   * récords y usa un `setNumber` negativo para no colisionar con las series efectivas.
   */
  async function completeWarmupSet(weight: number, reps: number, index: number) {
    if (!session || !currentStep) return
    const setLog: SetLog = { setNumber: -(index + 1), weight, reps, completed: true, warmup: true }
    await logSet(session.id, currentStep.order, setLog)
  }

  function skipRest() {
    if (rest) void endRest(rest, false)
  }

  function adjustRest(deltaSeconds: number) {
    setRest((current) => {
      if (!current) return current
      const endsAt = Math.max(Date.now(), current.endsAt + deltaSeconds * 1000)
      return { ...current, endsAt }
    })
  }

  function setRestPreset(totalSeconds: number) {
    setRest((current) => {
      if (!current) return current
      return { ...current, endsAt: Date.now() + totalSeconds * 1000, totalSeconds }
    })
  }

  function dismissCelebration() {
    setCelebration(null)
  }

  async function finishWorkout() {
    if (!session) return
    setRest(null)
    await finishWorkoutSession(session.id)
    await recalculateRecordsForSession(session.id)
    // Fase 28.2: mismo momento que el recálculo de récords — es el punto natural en el que
    // "volumen acumulado", "entrenos totales", etc. pueden haber cruzado un nuevo hito.
    const unlocked = await unlockNewAchievements()
    if (unlocked.length > 0) {
      await setSessionUnlockedAchievements(
        session.id,
        unlocked.map((a) => a.id),
      )
    }
  }

  async function moveExercise(order: number, direction: -1 | 1) {
    if (!session) return
    await moveSessionExercise(session.id, order, direction)
  }

  /** Aplica de una vez el resultado de un arrastre (Fase 21.1) sobre los huecos pendientes. */
  async function reorderExercises(orderedIds: number[]) {
    if (!session) return
    await reorderSessionExercises(session.id, orderedIds)
  }

  async function setExerciseSkipped(order: number, skipped: boolean) {
    if (!session) return
    await setSessionExerciseSkipped(session.id, order, skipped)
  }

  async function substituteExercise(order: number, newExerciseId: string, mode: 'auto' | 'carry' | 'fresh' = 'auto') {
    if (!session) return
    await substituteSessionExercise(session.id, order, newExerciseId, mode)
  }

  async function addExercise(exercise: Exercise) {
    if (!session) return
    await addSessionExercise(session.id, exercise)
  }

  return (
    <ActiveWorkoutContext.Provider
      value={{
        session,
        routine,
        plan,
        currentStep,
        completedCount,
        rest,
        celebration,
        dismissCelebration,
        startWorkout,
        completeSet,
        completeWarmupSet,
        skipRest,
        adjustRest,
        setRestPreset,
        finishWorkout,
        moveExercise,
        reorderExercises,
        setExerciseSkipped,
        substituteExercise,
        addExercise,
      }}
    >
      {children}
    </ActiveWorkoutContext.Provider>
  )
}
