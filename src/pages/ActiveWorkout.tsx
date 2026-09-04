import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useExercises } from '../hooks/useExercises'
import { useRestTimer } from '../hooks/useRestTimer'
import { useWakeLock } from '../hooks/useWakeLock'
import { useSettings } from '../hooks/useSettings'
import { useSessions } from '../hooks/useSessions'
import { useRecord } from '../hooks/useRecord'
import { useConfirm } from '../hooks/useConfirm'
import { useLatestBodyWeight } from '../hooks/useBodyWeight'
import { recordBodyWeight } from '../db/db'
import { computeWarmupSets } from '../lib/warmup'
import { suggestProgression } from '../lib/progression'
import { describeSet, findPreviousSet } from '../lib/workoutStats'
import { formatRecordValue } from '../lib/personalRecords'
import { playPrepGoSound, playPrepTickSound, playRestEndSound } from '../lib/sound'
import { IconList, IconTrophy } from '../components/icons'
import { NumberField } from '../components/NumberField'
import { WorkoutPlanSheet } from '../components/WorkoutPlanSheet'
import type { SideLog } from '../types/session'

const REST_PRESETS = [60, 90, 120, 180]

/** Fase 22: cronómetro de un ejercicio por tiempo, siempre en pausa hasta que el usuario lo arranca. */
type TimeStage = 'idle' | 'prep' | 'running'

/** Borrador de un lado de una serie unilateral (Fase 38.2): mismos campos que el registro normal. */
interface SideDraft {
  weight: string
  reps: string
  extraMagnitude: string
  extraMode: 'add' | 'assist'
}

function emptySideDraft(): SideDraft {
  return { weight: '', reps: '', extraMagnitude: '', extraMode: 'add' }
}

function sideDraftFrom(previous: SideLog | undefined, targetWeight: number | undefined, targetReps: number | undefined): SideDraft {
  const previousExtra = previous?.extraLoad
  return {
    weight: previous?.weight != null ? String(previous.weight) : String(targetWeight ?? ''),
    reps: previous?.reps != null ? String(previous.reps) : String(targetReps ?? ''),
    extraMagnitude: previousExtra != null ? String(Math.abs(previousExtra)) : String(targetWeight ?? ''),
    extraMode: previousExtra != null && previousExtra < 0 ? 'assist' : 'add',
  }
}

function signedExtraOf(draft: SideDraft): number {
  const value = draft.extraMagnitude === '' ? 0 : Number(draft.extraMagnitude)
  return draft.extraMode === 'assist' ? -value : value
}

export function ActiveWorkout() {
  const navigate = useNavigate()
  const {
    session,
    plan,
    currentStep,
    completedCount,
    rest,
    celebration,
    dismissCelebration,
    completeSet,
    completeWarmupSet,
    skipRest,
    adjustRest,
    setRestPreset,
    finishWorkout,
  } = useActiveWorkout()
  useWakeLock(Boolean(session))
  const confirm = useConfirm()
  const settings = useSettings()
  const finishedSessions = useSessions()
  const allExercises = useExercises({ includeArchived: true })
  const exercisesById = useMemo(
    () => new Map((allExercises ?? []).map((exercise) => [exercise.id, exercise])),
    [allExercises],
  )

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(interval)
  }, [])

  const { isResting, remainingSeconds: restRemaining } = useRestTimer(rest?.endsAt ?? null)

  // Fase 39: PR cacheado del ejercicio en curso, para la referencia en vivo de más abajo.
  const currentRecord = useRecord(currentStep?.exerciseId)

  const exercise = currentStep ? exercisesById.get(currentStep.exerciseId) : undefined
  const sessionExercise = session?.exercises.find((e) => e.order === currentStep?.order)
  // El calentamiento (Fase 11) no debe rellenar el peso/reps de la serie efectiva: se ignora
  // para el autorrelleno, igual que ya se ignora para el conteo del plan.
  const workingSets = sessionExercise?.sets.filter((s) => !s.warmup) ?? []
  const previousSet = workingSets[workingSets.length - 1]
  const warmupLoggedCount = sessionExercise?.sets.filter((s) => s.warmup).length ?? 0

  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  // Ejercicios de peso corporal (Fase 25.2): la carga es peso corporal + extra, y el extra puede
  // ser lastre (+) o asistencia (−). El teclado numérico propio no tiene tecla de signo, así que
  // el signo se elige aparte con un selector y la magnitud se teclea siempre en positivo.
  const [extraMagnitude, setExtraMagnitude] = useState('')
  const [extraMode, setExtraMode] = useState<'add' | 'assist'>('add')
  // Ejercicios unilaterales (Fase 38.2): un borrador por lado, con los mismos campos que el
  // registro normal (incluido lastre/asistencia, por si además es de peso corporal).
  const [leftDraft, setLeftDraft] = useState<SideDraft>(emptySideDraft)
  const [rightDraft, setRightDraft] = useState<SideDraft>(emptySideDraft)
  // Solo para kind 'time' unilateral: el cronómetro (un único reloj, reutilizado) se corre
  // primero para un lado y luego para el otro — `activeSide` dice cuál toca ahora mismo, y el
  // de la izquierda se guarda aparte en cuanto se cierra, antes de arrancar el de la derecha.
  const [activeSide, setActiveSide] = useState<'left' | 'right'>('left')
  const [leftDurationSeconds, setLeftDurationSeconds] = useState<number | null>(null)
  const latestBodyWeight = useLatestBodyWeight()
  // Cronómetro de los ejercicios por tiempo (Fase 19, arreglado en la Fase 22): estado
  // TOTALMENTE independiente del descanso (`rest`, en el contexto), con su propio `Date.now()`.
  // `currentStep` ya cambia al ejercicio de tiempo desde que EMPIEZA el descanso anterior (el
  // set que lo dispara ya se registró), así que si este cronómetro arrancara solo al cambiar de
  // paso, arrancaría de fondo durante el descanso y llegaría a la vista con tiempo ya corrido —
  // exactamente el bug reportado. Por eso se queda en 'idle' hasta que el usuario pulsa "Empezar".
  const [timeStage, setTimeStage] = useState<TimeStage>('idle')
  const [prepStartedAt, setPrepStartedAt] = useState<number | null>(null)
  const [stopwatchStart, setStopwatchStart] = useState<number | null>(null)
  const [timeTargetAlerted, setTimeTargetAlerted] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)
  const [warmupDismissed, setWarmupDismissed] = useState(false)
  const lastPrepTickRef = useRef<number | null>(null)

  useEffect(() => {
    if (!currentStep) return
    setWeight(previousSet?.weight != null ? String(previousSet.weight) : String(currentStep.targetWeight ?? ''))
    setReps(previousSet?.reps != null ? String(previousSet.reps) : String(currentStep.targetReps ?? ''))
    const previousExtra = previousSet?.extraLoad
    setExtraMode(previousExtra != null && previousExtra < 0 ? 'assist' : 'add')
    setExtraMagnitude(
      previousExtra != null ? String(Math.abs(previousExtra)) : String(currentStep.targetWeight ?? ''),
    )
    // Ejercicios unilaterales (Fase 38.2): mismo autorrelleno de arriba, pero un borrador por
    // lado, a partir de lo que se registró la vez anterior en cada uno.
    setLeftDraft(sideDraftFrom(previousSet?.left, currentStep.targetWeight, currentStep.targetReps))
    setRightDraft(sideDraftFrom(previousSet?.right, currentStep.targetWeight, currentStep.targetReps))
    setActiveSide('left')
    setLeftDurationSeconds(null)
    // Nunca arranca solo: siempre 'idle' al entrar en un paso nuevo (o al salir/cancelar, ya que
    // esto se dispara con cualquier cambio de serie/ejercicio), para no contaminar el siguiente.
    setTimeStage('idle')
    setPrepStartedAt(null)
    setStopwatchStart(null)
    setTimeTargetAlerted(false)
    setWarmupDismissed(false)
    lastPrepTickRef.current = null
    // Solo se re-ejecuta al avanzar de serie/ejercicio, no en cada cambio de `session`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep?.order, currentStep?.setNumber])

  const prepTargetSeconds = settings.timePrepCountdownSeconds ?? 3
  // `now` solo se refresca cada 250ms (más abajo), así que justo al capturar un `Date.now()`
  // nuevo para `prepStartedAt`/`stopwatchStart`, `now` puede quedarse unos ms por detrás de él
  // todavía — la resta daría negativo y `Math.floor` lo convertiría en -1 (un segundo de más en
  // la cuenta atrás, o el cronómetro empezando en -1). Se recorta a 0 para evitarlo.
  const prepElapsedSeconds =
    prepStartedAt !== null ? Math.floor(Math.max(0, now - prepStartedAt) / 1000) : 0
  const prepRemaining = timeStage === 'prep' ? Math.max(0, prepTargetSeconds - prepElapsedSeconds) : 0
  const elapsedSeconds =
    stopwatchStart !== null ? Math.floor(Math.max(0, now - stopwatchStart) / 1000) : 0

  function startTimeExercise() {
    if (prepTargetSeconds > 0) {
      setTimeStage('prep')
      setPrepStartedAt(Date.now())
    } else {
      setTimeStage('running')
      setStopwatchStart(Date.now())
      playPrepGoSound()
      navigator.vibrate?.(60)
    }
  }

  // Tic por segundo durante la preparación ("3… 2… 1…"), y señal distinta al arrancar de verdad.
  useEffect(() => {
    if (timeStage !== 'prep') return
    if (prepRemaining === lastPrepTickRef.current) return
    lastPrepTickRef.current = prepRemaining
    if (prepRemaining > 0) {
      playPrepTickSound()
      return
    }
    setTimeStage('running')
    setStopwatchStart(Date.now())
    playPrepGoSound()
    navigator.vibrate?.(60)
  }, [timeStage, prepRemaining])

  // Pitido + vibración al llegar al objetivo (Fase 19): mismo mecanismo que el fin del
  // descanso, pero el cronómetro sigue corriendo — solo "Completar serie" lo detiene.
  useEffect(() => {
    if (stopwatchStart === null || timeTargetAlerted) return
    const target = currentStep?.targetDurationSeconds
    if (!target || elapsedSeconds < target) return
    setTimeTargetAlerted(true)
    playRestEndSound()
    navigator.vibrate?.([200, 100, 200])
  }, [elapsedSeconds, stopwatchStart, timeTargetAlerted, currentStep?.targetDurationSeconds])

  if (!session) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="font-display text-2xl">No hay ningún entreno en curso</p>
        <p className="max-w-xs text-sm text-ink-muted">
          Empieza un entreno desde una rutina para registrar tus series aquí.
        </p>
        <Link
          to="/rutinas"
          className="mt-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink"
        >
          Ir a Rutinas
        </Link>
      </div>
    )
  }

  const elapsedMinutes = Math.floor((now - session.startTime) / 60000)
  const allDone = !currentStep

  // Fase 39: referencia en vivo — qué se hizo la vez anterior en esta misma serie (o la última
  // registrada de esa sesión, si tuvo menos series) y el PR ya cacheado. Solo lectura del
  // historial ya guardado; nada nuevo que calcular ni cachear.
  const referenceSet = currentStep
    ? findPreviousSet(finishedSessions ?? [], currentStep.exerciseId, session.id, currentStep.setNumber)
    : undefined
  const recordText = currentRecord ? formatRecordValue(currentRecord) : ''

  // Calentamiento y progresión (Fase 11, MEJORAS.md): solo antes de la primera serie efectiva
  // de cada ejercicio, y solo si el usuario no las ha desactivado en Ajustes. Los ejercicios de
  // peso corporal (Fase 25.2) quedan fuera: ambas asumen un peso libre que se sube/baja a mano,
  // no una carga derivada del peso corporal. Los unilaterales (Fase 38.2) también quedan fuera:
  // ambas sugieren un único peso, que no tiene un lado claro al que aplicarlo.
  const isFirstSetOfExercise = currentStep?.setNumber === 1
  const isUnilateralExercise = exercise?.isUnilateral ?? false
  const showAssistance =
    isFirstSetOfExercise &&
    exercise?.kind === 'reps' &&
    !exercise.isBodyweight &&
    !isUnilateralExercise &&
    !warmupDismissed

  const isBodyweightExercise = exercise?.kind === 'reps' && exercise.isBodyweight
  const currentBodyWeight = latestBodyWeight?.weight
  const extraValue = extraMagnitude === '' ? 0 : Number(extraMagnitude)
  const signedExtra = extraMode === 'assist' ? -extraValue : extraValue
  const totalLoad = currentBodyWeight != null ? currentBodyWeight + signedExtra : undefined
  const leftTotalLoad = currentBodyWeight != null ? currentBodyWeight + signedExtraOf(leftDraft) : undefined
  const rightTotalLoad = currentBodyWeight != null ? currentBodyWeight + signedExtraOf(rightDraft) : undefined

  async function handleRegisterBodyWeight(value: number | undefined) {
    if (value == null || value <= 0) return
    await recordBodyWeight(value)
  }

  const workWeight = weight === '' ? undefined : Number(weight)
  const warmupSuggestions =
    showAssistance && settings.warmupEnabled && workWeight != null && workWeight > 0
      ? computeWarmupSets(workWeight, reps === '' ? (currentStep?.targetReps ?? 8) : Number(reps), settings.warmupSets ?? 3)
      : []

  const progressionSuggestion =
    showAssistance && settings.progressionEnabled && currentStep?.targetReps != null && finishedSessions
      ? suggestProgression(
          finishedSessions,
          currentStep.exerciseId,
          currentStep.targetReps,
          settings.progressionIncrementKg ?? 2.5,
        )
      : null

  /** Un lado de una serie unilateral reps (Fase 38.2), con o sin peso corporal. */
  function sideRepsInput(draft: SideDraft): SideLog {
    return isBodyweightExercise
      ? {
          bodyWeightUsed: currentBodyWeight,
          extraLoad: signedExtraOf(draft),
          reps: draft.reps === '' ? undefined : Number(draft.reps),
        }
      : {
          weight: draft.weight === '' ? undefined : Number(draft.weight),
          reps: draft.reps === '' ? undefined : Number(draft.reps),
        }
  }

  function resetStopwatch() {
    setTimeStage('idle')
    setPrepStartedAt(null)
    setStopwatchStart(null)
    setTimeTargetAlerted(false)
  }

  async function handleCompleteSet() {
    if (!currentStep) return
    if (isBodyweightExercise && currentBodyWeight == null) return // pendiente de registrar peso corporal

    if (isUnilateralExercise && exercise?.kind === 'time') {
      if (activeSide === 'left') {
        // Este toque solo cierra el lado izquierdo; el derecho se registra después, no la serie entera todavía.
        setLeftDurationSeconds(stopwatchStart !== null ? elapsedSeconds : null)
        resetStopwatch()
        setActiveSide('right')
        return
      }
      await completeSet({
        left: leftDurationSeconds != null ? { durationSeconds: leftDurationSeconds } : undefined,
        right: stopwatchStart !== null ? { durationSeconds: elapsedSeconds } : undefined,
      })
      return
    }

    if (isUnilateralExercise) {
      await completeSet({ left: sideRepsInput(leftDraft), right: sideRepsInput(rightDraft) })
      return
    }

    await completeSet({
      weight: exercise?.kind === 'reps' && !isBodyweightExercise && weight !== '' ? Number(weight) : undefined,
      reps: exercise?.kind === 'reps' && reps !== '' ? Number(reps) : undefined,
      // Duración real transcurrida, no la objetivo (Fase 19): el cronómetro sigue corriendo
      // aunque se supere el objetivo, así que lo que se registra es lo que ha marcado el reloj.
      durationSeconds: exercise?.kind === 'time' && stopwatchStart !== null ? elapsedSeconds : undefined,
      bodyWeightUsed: isBodyweightExercise ? currentBodyWeight : undefined,
      extraLoad: isBodyweightExercise ? signedExtra : undefined,
    })
  }

  async function handleFinish() {
    if (!session) return
    const remaining = plan.length - completedCount
    if (
      remaining > 0 &&
      !(await confirm({
        title: 'Finalizar entreno',
        message: `Quedan ${remaining} series sin registrar. ¿Finalizar el entreno igualmente?`,
        confirmText: 'Finalizar',
        cancelText: 'Seguir entrenando',
      }))
    ) {
      return
    }
    const finishedSessionId = session.id
    await finishWorkout()
    navigate(`/resumen/${finishedSessionId}`)
  }

  return (
    <div className="flex flex-col gap-5 py-6">
      {celebration && (
        <button
          type="button"
          onClick={dismissCelebration}
          className="animate-pr-pop fixed left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-50 flex items-center gap-3 rounded-2xl border border-accent bg-surface p-4 text-left shadow-2xl"
        >
          <IconTrophy className="size-8 shrink-0 text-accent" />
          <div>
            <p className="font-display text-2xl text-accent">¡Nuevo PR!</p>
            <p className="text-sm text-ink-muted">{exercisesById.get(celebration.exerciseId)?.name}</p>
          </div>
        </button>
      )}

      <div className="flex items-center justify-between">
        <div>
          <p className="font-display text-2xl">{session.routineName}</p>
          <p className="text-sm text-ink-muted tabular-nums">{elapsedMinutes} min</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            aria-label="Plan del entreno"
            className="rounded-full border border-border p-2 text-ink-muted transition-colors hover:text-ink"
          >
            <IconList className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleFinish}
            className="rounded-full border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Finalizar
          </button>
        </div>
      </div>

      <WorkoutPlanSheet open={planOpen} onClose={() => setPlanOpen(false)} />

      {allDone ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-accent bg-surface p-8 text-center">
          <p className="font-display text-3xl">¡Entreno completado!</p>
          <p className="text-sm text-ink-muted">Has registrado todas las series de la rutina.</p>
          <button
            type="button"
            onClick={handleFinish}
            className="w-full rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Finalizar entreno
          </button>
        </div>
      ) : isResting ? (
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-medium text-ink-muted">Descanso</p>
          <p className="font-display text-8xl tabular-nums text-accent">{restRemaining}</p>
          <p className="text-sm text-ink-muted">Siguiente: {exercise?.name}</p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => adjustRest(-15)}
              aria-label="Quitar 15 segundos"
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              −15 s
            </button>
            <button
              type="button"
              onClick={() => adjustRest(15)}
              aria-label="Añadir 15 segundos"
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              +15 s
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {REST_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRestPreset(preset)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  rest?.totalSeconds === preset
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-border text-ink-muted'
                }`}
              >
                {preset}s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={skipRest}
            className="rounded-2xl border border-border px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            Saltar descanso
          </button>
        </div>
      ) : (
        <>
          {(warmupSuggestions.length > 0 || progressionSuggestion) && (
            <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Antes de empezar</p>
                <button
                  type="button"
                  onClick={() => setWarmupDismissed(true)}
                  className="text-xs font-medium text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
                >
                  Ocultar
                </button>
              </div>

              {progressionSuggestion && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-3">
                  <p className="text-sm">
                    La última vez lo bordaste. Prueba{' '}
                    <span className="font-semibold text-accent">{progressionSuggestion.suggestedWeight} kg</span>{' '}
                    (+{progressionSuggestion.incrementKg} kg).
                  </p>
                  <button
                    type="button"
                    onClick={() => setWeight(String(progressionSuggestion.suggestedWeight))}
                    className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink"
                  >
                    Usar
                  </button>
                </div>
              )}

              {warmupSuggestions.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-ink-muted">Calentamiento sugerido</p>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {warmupSuggestions.map((suggestion, index) => {
                      const done = index < warmupLoggedCount
                      return (
                        <li key={index} className="flex items-center justify-between text-sm">
                          <span className={done ? 'text-ink-muted line-through' : ''}>
                            {suggestion.weight} kg × {suggestion.reps}
                          </span>
                          {!done && (
                            <button
                              type="button"
                              onClick={() => completeWarmupSet(suggestion.weight, suggestion.reps, index)}
                              className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                            >
                              Registrar
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Transición al pasar de serie (Fase 21.3): la card entera cambia con una key ligada
              a la serie/ejercicio actual, así que cada "Completar serie" dispara un fundido
              breve en vez de refrescar de golpe. */}
          <AnimatePresence mode="wait">
          <motion.div
            key={`${currentStep?.order}-${currentStep?.setNumber}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-4 min-[400px]:p-6"
          >
          <div>
            {currentStep && currentStep.roundSize > 1 && (
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">Superserie</p>
            )}
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-3xl">{exercise?.name ?? 'Ejercicio'}</p>
              <button
                type="button"
                onClick={() => setPlanOpen(true)}
                className="shrink-0 text-xs font-medium text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
              >
                Sustituir / omitir
              </button>
            </div>
            <p className="text-sm text-ink-muted">
              Serie {currentStep?.setNumber} de {currentStep?.targetSets}
            </p>

            {/* Fase 39: referencia en vivo — discreta (texto pequeño, apoyo) pero visible, para
                progresar sin salir a mirar el historial. Nunca inventa datos: "primera vez" si
                no hay sesión anterior con este ejercicio, y el PR solo aparece si existe. */}
            {currentStep && (
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-muted">
                <span>
                  {referenceSet
                    ? `Última vez: ${describeSet(referenceSet, exercise?.kind ?? 'reps')}`
                    : 'Primera vez con este ejercicio'}
                </span>
                {recordText && <span>PR: {recordText}</span>}
              </p>
            )}
          </div>

          {/* Debajo de ~380px, Peso/Reps se apilan a ancho completo en vez de compartir fila: a
              dos columnas no cabían con margen (el − quedaba cortado/solapado). */}
          {isBodyweightExercise ? (
            currentBodyWeight == null ? (
              <BodyWeightPrompt onSave={handleRegisterBodyWeight} />
            ) : isUnilateralExercise ? (
              <div className="flex flex-col gap-3">
                <div className="rounded-2xl bg-surface-2 p-3 text-center">
                  <span className="text-xs font-medium text-ink-muted">Peso corporal</span>
                  <p className="font-display text-2xl tabular-nums text-ink">{currentBodyWeight} kg</p>
                </div>
                <SideBodyweightFields
                  sideLabel="Izquierda"
                  draft={leftDraft}
                  onChange={setLeftDraft}
                  totalLoad={leftTotalLoad}
                />
                <SideBodyweightFields
                  sideLabel="Derecha"
                  draft={rightDraft}
                  onChange={setRightDraft}
                  totalLoad={rightTotalLoad}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="rounded-2xl bg-surface-2 p-3 text-center">
                  <span className="text-xs font-medium text-ink-muted">Peso corporal</span>
                  <p className="font-display text-2xl tabular-nums text-ink">{currentBodyWeight} kg</p>
                </div>

                <fieldset className="flex gap-2">
                  <legend className="sr-only">Lastre o asistencia</legend>
                  <button
                    type="button"
                    onClick={() => setExtraMode('add')}
                    aria-pressed={extraMode === 'add'}
                    className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                      extraMode === 'add'
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-border bg-canvas text-ink-muted'
                    }`}
                  >
                    + Lastre
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtraMode('assist')}
                    aria-pressed={extraMode === 'assist'}
                    className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                      extraMode === 'assist'
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-border bg-canvas text-ink-muted'
                    }`}
                  >
                    − Asistencia
                  </button>
                </fieldset>

                <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                  <NumberField
                    key="extra"
                    label={extraMode === 'assist' ? 'Asistencia' : 'Lastre'}
                    suffix="kg"
                    value={extraMagnitude === '' ? undefined : Number(extraMagnitude)}
                    onChange={(v) => setExtraMagnitude(v == null ? '' : String(v))}
                    stepOptions={[1.25, 2.5, 5]}
                    allowDecimal
                  />
                  <NumberField
                    key="reps"
                    label="Reps"
                    value={reps === '' ? undefined : Number(reps)}
                    onChange={(v) => setReps(v == null ? '' : String(v))}
                    stepOptions={[1]}
                  />
                </div>

                <p className="text-center text-sm text-ink-muted">
                  Carga total: <span className="font-semibold text-ink">{totalLoad} kg</span>
                </p>
              </div>
            )
          ) : exercise?.kind === 'reps' ? (
            isUnilateralExercise ? (
              <div className="flex flex-col gap-3">
                <SideRepsFields sideLabel="Izquierda" draft={leftDraft} onChange={setLeftDraft} />
                <SideRepsFields sideLabel="Derecha" draft={rightDraft} onChange={setRightDraft} />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
                <NumberField
                  key="weight"
                  label="Peso"
                  suffix="kg"
                  value={weight === '' ? undefined : Number(weight)}
                  onChange={(v) => setWeight(v == null ? '' : String(v))}
                  stepOptions={[1.25, 2.5, 5]}
                  allowDecimal
                />
                <NumberField
                  key="reps"
                  label="Reps"
                  value={reps === '' ? undefined : Number(reps)}
                  onChange={(v) => setReps(v == null ? '' : String(v))}
                  stepOptions={[1]}
                />
              </div>
            )
          ) : timeStage === 'idle' ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface-2 p-6">
              {isUnilateralExercise && (
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {activeSide === 'left' ? 'Lado izquierdo' : `Lado derecho · Izquierda: ${leftDurationSeconds ?? 0}s`}
                </p>
              )}
              <span className="text-xs font-medium text-ink-muted">
                {currentStep?.targetDurationSeconds ? `Objetivo: ${currentStep.targetDurationSeconds} s` : 'Cronómetro'}
              </span>
              <p className="font-display text-7xl tabular-nums text-ink">0s</p>
              <button
                type="button"
                onClick={startTimeExercise}
                className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-95"
              >
                {isUnilateralExercise ? `Empezar (${activeSide === 'left' ? 'izquierda' : 'derecha'})` : 'Empezar'}
              </button>
            </div>
          ) : timeStage === 'prep' ? (
            <div className="flex flex-col items-center gap-1 rounded-2xl bg-surface-2 p-6">
              {isUnilateralExercise && (
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">
                  {activeSide === 'left' ? 'Lado izquierdo' : 'Lado derecho'}
                </p>
              )}
              <span className="text-xs font-medium text-ink-muted">Prepárate</span>
              <AnimatePresence mode="wait">
                <motion.p
                  key={prepRemaining}
                  initial={{ opacity: 0, scale: 1.3 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15 }}
                  className="font-display text-8xl tabular-nums text-accent"
                >
                  {prepRemaining}
                </motion.p>
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 rounded-2xl bg-surface-2 p-6">
              {isUnilateralExercise && (
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">
                  {activeSide === 'left' ? 'Lado izquierdo' : 'Lado derecho'}
                </p>
              )}
              <span className="text-xs font-medium text-ink-muted">
                {currentStep?.targetDurationSeconds ? `Objetivo: ${currentStep.targetDurationSeconds} s` : 'Cronómetro'}
              </span>
              <p
                className={`font-display text-7xl tabular-nums ${timeTargetAlerted ? 'text-accent' : 'text-ink'}`}
              >
                {elapsedSeconds}s
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleCompleteSet}
            disabled={isBodyweightExercise && currentBodyWeight == null}
            className="w-full rounded-2xl bg-accent py-4 text-lg font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            {isUnilateralExercise && exercise?.kind === 'time' && activeSide === 'left'
              ? 'Registrar izquierda →'
              : 'Completar serie'}
          </button>
          </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  )
}

/**
 * Aviso amable (Fase 25.2) cuando se usa un ejercicio de peso corporal sin tener el peso
 * corporal registrado todavía: pide el dato aquí mismo, sin salir del entreno en curso.
 */
function BodyWeightPrompt({ onSave }: { onSave: (value: number | undefined) => void }) {
  const [draft, setDraft] = useState<number | undefined>(undefined)

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-surface-2 p-4 text-center">
      <p className="text-sm text-ink-muted">
        Este ejercicio usa tu peso corporal como carga base. Regístralo para poder completar la serie.
      </p>
      <NumberField
        label="Peso corporal"
        suffix="kg"
        value={draft}
        onChange={setDraft}
        stepOptions={[0.5, 1, 5]}
        allowDecimal
      />
      <button
        type="button"
        onClick={() => onSave(draft)}
        disabled={draft == null || draft <= 0}
        className="rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        Guardar peso corporal
      </button>
    </div>
  )
}

/** Peso + reps de un lado de una serie unilateral (Fase 38.2), sin peso corporal de por medio. */
function SideRepsFields({
  sideLabel,
  draft,
  onChange,
}: {
  sideLabel: string
  draft: SideDraft
  onChange: (draft: SideDraft) => void
}) {
  return (
    <div className="rounded-2xl border border-border bg-canvas p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{sideLabel}</p>
      <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
        <NumberField
          key={`${sideLabel}-weight`}
          label="Peso"
          suffix="kg"
          value={draft.weight === '' ? undefined : Number(draft.weight)}
          onChange={(v) => onChange({ ...draft, weight: v == null ? '' : String(v) })}
          stepOptions={[1.25, 2.5, 5]}
          allowDecimal
        />
        <NumberField
          key={`${sideLabel}-reps`}
          label="Reps"
          value={draft.reps === '' ? undefined : Number(draft.reps)}
          onChange={(v) => onChange({ ...draft, reps: v == null ? '' : String(v) })}
          stepOptions={[1]}
        />
      </div>
    </div>
  )
}

/**
 * Lastre/asistencia + reps de un lado de una serie unilateral de peso corporal (Fase 38.2): cada
 * lado tiene su propio extra sobre el MISMO peso corporal (no tendría sentido registrar dos
 * pesos corporales distintos en la misma serie).
 */
function SideBodyweightFields({
  sideLabel,
  draft,
  onChange,
  totalLoad,
}: {
  sideLabel: string
  draft: SideDraft
  onChange: (draft: SideDraft) => void
  totalLoad: number | undefined
}) {
  return (
    <div className="rounded-2xl border border-border bg-canvas p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{sideLabel}</p>
      <fieldset className="flex gap-2">
        <legend className="sr-only">Lastre o asistencia — {sideLabel}</legend>
        <button
          type="button"
          onClick={() => onChange({ ...draft, extraMode: 'add' })}
          aria-pressed={draft.extraMode === 'add'}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
            draft.extraMode === 'add' ? 'border-accent bg-accent text-accent-ink' : 'border-border bg-surface text-ink-muted'
          }`}
        >
          + Lastre
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...draft, extraMode: 'assist' })}
          aria-pressed={draft.extraMode === 'assist'}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
            draft.extraMode === 'assist' ? 'border-accent bg-accent text-accent-ink' : 'border-border bg-surface text-ink-muted'
          }`}
        >
          − Asistencia
        </button>
      </fieldset>

      <div className="mt-2 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
        <NumberField
          key={`${sideLabel}-extra`}
          label={draft.extraMode === 'assist' ? 'Asistencia' : 'Lastre'}
          suffix="kg"
          value={draft.extraMagnitude === '' ? undefined : Number(draft.extraMagnitude)}
          onChange={(v) => onChange({ ...draft, extraMagnitude: v == null ? '' : String(v) })}
          stepOptions={[1.25, 2.5, 5]}
          allowDecimal
        />
        <NumberField
          key={`${sideLabel}-reps`}
          label="Reps"
          value={draft.reps === '' ? undefined : Number(draft.reps)}
          onChange={(v) => onChange({ ...draft, reps: v == null ? '' : String(v) })}
          stepOptions={[1]}
        />
      </div>

      {totalLoad != null && (
        <p className="mt-2 text-center text-sm text-ink-muted">
          Carga total: <span className="font-semibold text-ink">{totalLoad} kg</span>
        </p>
      )}
    </div>
  )
}
