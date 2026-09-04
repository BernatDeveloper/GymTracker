import Dexie, { type Table } from 'dexie'
import type { Settings } from '../types/settings'
import type { Exercise, ExerciseKind, MuscleGroup } from '../types/exercise'
import type { Routine, RoutineExercise } from '../types/routine'
import type { SessionExercise, SetLog, WorkoutSession } from '../types/session'
import type { PersonalRecord } from '../types/record'
import type { BodyWeightEntry } from '../types/bodyWeight'
import type { AchievementUnlock } from '../types/achievementUnlock'
import { BACKUP_VERSION, type Backup } from '../types/backup'
import { ROUTINE_SHARE_TYPE, ROUTINE_SHARE_VERSION, type RoutineShare } from '../types/routineShare'
import { SEED_EXERCISES } from '../seed/exercises'
import { computeBestForExercise, mergeSetIntoBest, recordImproved } from '../lib/personalRecords'
import { computeAchievements, type Achievement } from '../lib/achievements'
import {
  getBackupSchemaVersion,
  isBackupSchemaSupported,
  isValidBackup,
  normalizeBackupForCurrentSchema,
} from '../lib/backup'
import { parseRoutineShare, planExerciseImports, type ExerciseImportResolution } from '../lib/routineShare'
import { sanitizeSupersets } from '../lib/supersets'

export type SettingsRow = Settings & { id: number }

/** Fila única: preferencias de la app viven en un solo registro. */
export const SETTINGS_ID = 1

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  weightUnit: 'kg',
  warmupEnabled: false,
  warmupSets: 3,
  progressionEnabled: false,
  progressionIncrementKg: 2.5,
  weeklyGoal: 3,
  backupReminderDays: 14,
  timePrepCountdownSeconds: 3,
}

/**
 * CHANGELOG de versiones Dexie — cada entrada es un `db.version(n).stores({...})` en el
 * constructor de abajo. Regla de oro: **nunca se modifica una versión ya publicada**; para
 * cambiar el esquema (nuevos campos, tablas, índices) se añade una versión nueva.
 *
 * Si la versión nueva solo añade tablas/índices, Dexie no toca los datos existentes y no hace
 * falta `.upgrade()`. Si cambia la FORMA de filas ya existentes (nuevo campo con valor por
 * defecto, renombrado, restructuración), hay que encadenar `.upgrade(tx => ...)` para
 * transformar esas filas — si no, los usuarios que ya tenían datos se quedan con `undefined`
 * donde el resto del código espera un valor.
 *
 * v1 — `settings`: preferencias (tema, unidad de peso).
 * v2 — `exercises`: catálogo de ejercicios (seed + personalizados).
 * v3 — `routines`: rutinas con sus ejercicios y superseries.
 * v4 — `sessions`: entrenos ejecutados, con guardado incremental de series.
 * v5 — `records`: récords personales cacheados por ejercicio.
 * v6 — `exercises` gana `isArchived` (borrado lógico, MEJORAS.md Fase 9.1). `.upgrade()`
 *      rellena `isArchived: false` en los ejercicios ya existentes: sin esto, cualquiera que
 *      ya tuviera el catálogo se quedaría con `isArchived: undefined`, y los filtros que
 *      esperan un booleano (`!exercise.isArchived`) se comportan bien con `undefined` en JS,
 *      pero lo dejamos explícito para que el dato en disco coincida siempre con el tipo.
 *
 * Sin versión nueva — `sessions.exercises[]` gana campos opcionales (`targetSets`, `restSeconds`,
 * `supersetGroup`, `skipped`...) para el control del entreno en vivo (MEJORAS.md Fase 10). No
 * hace falta `.upgrade()` ni tocar `.stores()`: son campos puramente aditivos y opcionales, no
 * se indexan, y el código los trata como "sesión antigua, sin snapshot propio" cuando faltan
 * (recae en el plan de la rutina). Esto es lo contrario del caso de `isArchived` de arriba:
 * ahí el campo era booleano y requerido en el tipo, así que un `undefined` en disco habría sido
 * ambiguo con "no lo sé" vs "no está archivado"; aquí `undefined` tiene un significado propio
 * y válido ("esta sesión es de antes de la Fase 10"), así que no hace falta backfill.
 *
 * Sin versión nueva — `settings` gana los ajustes de asistencia inteligente (`warmupEnabled`,
 * `warmupSets`, `progressionEnabled`, `progressionIncrementKg`, MEJORAS.md Fase 11) y
 * `sessions.exercises[].sets[]` gana `warmup?: boolean`. Mismo razonamiento que el bloque de
 * arriba: campos opcionales y sin índice; `useSettings()` rellena los que falten con
 * `DEFAULT_SETTINGS` al leer, así que no hace falta `.upgrade()`.
 *
 * Sin versión nueva — `settings` gana `weeklyGoal` y `sessions` gana `prExerciseIds` (cierre de
 * sesión y motivación, MEJORAS.md Fase 12). Mismo razonamiento: opcionales, sin índice, con
 * valor por defecto en `DEFAULT_SETTINGS`/tratados como "sin PRs registrados" si faltan.
 *
 * Sin versión nueva — `settings` gana los ajustes de notificaciones (`notifyRestEnd`,
 * `reminderEnabled`, `reminderDays`, `reminderTime`, `streakNudgeEnabled`, MEJORAS.md Fase 13).
 * Mismo razonamiento: opcionales, sin índice, con valor por defecto en `DEFAULT_SETTINGS`. El
 * permiso del navegador (`Notification.permission`) vive fuera de Dexie por completo.
 *
 * Sin versión nueva — `settings` gana `lastBackupAt` y `backupReminderDays` (persistencia y
 * backup, PERSISTENCIA.md Fase 14). Mismo razonamiento de siempre: opcionales, sin índice, con
 * valor por defecto en `DEFAULT_SETTINGS` (salvo `lastBackupAt`, cuyo `undefined` significa
 * legítimamente "todavía no se ha hecho ninguna copia").
 *
 * Sin versión nueva — `settings` gana `timePrepCountdownSeconds` (cuenta atrás de preparación
 * antes del cronómetro de un ejercicio por tiempo, MEJORAS-3.md Fase 22). Mismo razonamiento de
 * siempre: opcional, sin índice, con valor por defecto (3 s) en `DEFAULT_SETTINGS`.
 *
 * v7 — nueva tabla `bodyWeights` (historial de peso corporal, MEJORAS-5.md Fase 25.1) y
 *      `exercises` gana `isBodyweight` (Fase 25.2). Mismo caso que `isArchived` en la v6: es un
 *      booleano requerido en el tipo, así que hace falta `.upgrade()` para rellenar `false` en
 *      los ejercicios ya existentes y que el dato en disco no se quede en `undefined`.
 *
 * Sin versión nueva — `sessions.exercises[].sets[]` gana `bodyWeightUsed`/`extraLoad` (Fase
 * 25.2): opcionales, sin índice, presentes solo en series de ejercicios de peso corporal. Mismo
 * razonamiento de siempre para campos aditivos.
 *
 * v8 — nueva tabla `achievementUnlocks` (fecha del primer desbloqueo de cada logro, MEJORAS-5.md
 * Fase 28.2). Tabla nueva y vacía: no hace falta `.upgrade()` — los logros ya conseguidos antes
 * de esta fase se registran solos, sin avisar de ellos, la primera vez que arranca la app
 * (`reconcileAchievementUnlocks()` en `App.tsx`), igual que ya hacía `db.on('populate')` con el
 * catálogo de ejercicios semilla.
 *
 * Sin versión nueva — `sessions` gana `unlockedAchievementIds` (Fase 28.2): opcional, sin
 * índice, mismo patrón que `prExerciseIds` (Fase 12.1).
 *
 * v9 — el seed de ejercicios se pone al día (MEJORAS-6.md Fase 31.6): "Zancadas" pasa a usar
 *      peso corporal y se añade "Flexiones" (no existía). No cambia ningún índice — `.stores({})`
 *      solo para poder colgar el `.upgrade()` — pero SÍ hace falta migración: `SEED_EXERCISES`
 *      solo siembra una base de datos nueva (`db.on('populate')`), así que quien ya tuviera la
 *      app instalada no vería estos cambios sin tocar sus filas ya existentes a mano.
 *
 * v10 — se retiran las notificaciones programadas (recordatorio de entreno y aviso de racha en
 *       riesgo, MEJORAS-9.md Fase 34.5) y la descripción de las rutinas (Fase 34.3). No cambia
 *       ningún índice — `.stores({})` solo para poder colgar el `.upgrade()` — pero SÍ hace
 *       falta migración: quita de `settings` los campos `notifyRestEnd`, `reminderEnabled`,
 *       `reminderDays`, `reminderTime` y `streakNudgeEnabled`, y de cada `routine` el campo
 *       `description`. Sin esto, esos campos se quedarían huérfanos en disco (nadie los borra
 *       solo por dejar de leerlos) y el backup exportado seguiría arrastrándolos indefinidamente.
 *
 * v11 — `routines` gana `order` (reordenar rutinas a mano, MEJORAS-12.md Fase 37.3): campo
 *       numérico requerido, así que hace falta `.upgrade()` para rellenarlo en las rutinas ya
 *       existentes — se les asigna el mismo orden que ya tenían de forma implícita (más
 *       recientemente actualizada primero) para que a nadie se le reordene la lista de golpe al
 *       actualizar. Se indexa (`routines: 'id, updatedAt, order'`) porque `useRoutines()` pasa a
 *       ordenar por este campo en vez de por `updatedAt`.
 *
 * v12 — `exercises` gana `isUnilateral` (ejercicios por lados, MEJORAS-12.md Fase 38.1): mismo
 *       caso que `isArchived`/`isBodyweight` — booleano requerido en el tipo, así que hace falta
 *       `.upgrade()` para rellenar `false` en los ejercicios ya existentes. No se indexa (nunca
 *       se filtra por él, solo se lee al mostrar/registrar un ejercicio concreto).
 *
 * v13 — el seed marca como unilaterales cuatro ejercicios que por definición se hacen lado a
 *       lado (zancadas, curl concentrado, plancha lateral, patada de glúteo en polea). Mismo
 *       caso que "Zancadas" pasando a peso corporal en la v9: `db.on('populate')` solo siembra
 *       una base nueva, así que quien ya tuviera la app instalada no vería el cambio sin
 *       `.upgrade()` — y, como allí, solo si nadie ha editado ya el ejercicio (`isCustom`), para
 *       no pisar la variante propia de quien ya lo hubiera personalizado.
 */
class GymTrackerDB extends Dexie {
  settings!: Table<SettingsRow, number>
  exercises!: Table<Exercise, string>
  routines!: Table<Routine, string>
  sessions!: Table<WorkoutSession, string>
  records!: Table<PersonalRecord, string>
  bodyWeights!: Table<BodyWeightEntry, string>
  achievementUnlocks!: Table<AchievementUnlock, string>

  constructor() {
    super('gymtracker')
    this.version(1).stores({
      settings: 'id',
    })
    this.version(2).stores({
      exercises: 'id, name, muscleGroup, kind, isCustom',
    })
    this.version(3).stores({
      routines: 'id, updatedAt',
    })
    this.version(4).stores({
      sessions: 'id, routineId, date, endTime',
    })
    this.version(5).stores({
      records: 'exerciseId, achievedAt',
    })
    this.version(6)
      .stores({
        exercises: 'id, name, muscleGroup, kind, isCustom, isArchived',
      })
      .upgrade(async (tx) => {
        await tx
          .table('exercises')
          .toCollection()
          .modify((exercise: Exercise) => {
            exercise.isArchived = false
          })
      })
    this.version(7)
      .stores({
        bodyWeights: 'id, date',
        exercises: 'id, name, muscleGroup, kind, isCustom, isArchived',
      })
      .upgrade(async (tx) => {
        await tx
          .table('exercises')
          .toCollection()
          .modify((exercise: Exercise) => {
            exercise.isBodyweight = false
          })
      })
    this.version(8).stores({
      achievementUnlocks: 'id',
    })
    this.version(9)
      .stores({})
      .upgrade(async (tx) => {
        // "Zancadas" pasa a usar peso corporal en el seed (Fase 31.6) — solo si nadie la ha
        // editado ya (`isCustom`): a partir de ahí es la variante del usuario, no la de fábrica,
        // y no le pisamos la elección.
        const zancadas = await tx.table('exercises').get('zancadas')
        if (zancadas && !zancadas.isCustom) {
          await tx.table('exercises').update('zancadas', { isBodyweight: true })
        }
        // "Flexiones" es un ejercicio nuevo en el seed (no existía antes de esta fase): se añade
        // también a quien ya tuviera la app instalada, igual que el resto del catálogo semilla.
        const flexiones = await tx.table('exercises').get('flexiones')
        if (!flexiones) {
          await tx.table('exercises').add({
            id: 'flexiones',
            name: 'Flexiones',
            muscleGroup: 'pecho',
            kind: 'reps',
            isCustom: false,
            isArchived: false,
            isBodyweight: true,
          })
        }
      })
    this.version(10)
      .stores({})
      .upgrade(async (tx) => {
        // Retira los ajustes de notificaciones programadas (Fase 34.5): campos opcionales, así
        // que basta con borrarlos, no con rellenarlos con un valor por defecto.
        await tx
          .table('settings')
          .toCollection()
          .modify((settings) => {
            delete settings.notifyRestEnd
            delete settings.reminderEnabled
            delete settings.reminderDays
            delete settings.reminderTime
            delete settings.streakNudgeEnabled
          })
        // Retira la descripción de las rutinas (Fase 34.3): igual de opcional, mismo tratamiento.
        await tx
          .table('routines')
          .toCollection()
          .modify((routine) => {
            delete routine.description
          })
      })
    this.version(11)
      .stores({
        routines: 'id, updatedAt, order',
      })
      .upgrade(async (tx) => {
        // Asigna `order` según el orden implícito de siempre (más reciente primero), para que la
        // lista no salte al actualizar: la rutina más recientemente editada queda con el `order`
        // más bajo (aparece primera), igual que ya pasaba ordenando por `updatedAt` descendente.
        const routines = await tx.table('routines').orderBy('updatedAt').reverse().toArray()
        for (let i = 0; i < routines.length; i++) {
          await tx.table('routines').update(routines[i].id, { order: i })
        }
      })
    this.version(12)
      .stores({})
      .upgrade(async (tx) => {
        await tx
          .table('exercises')
          .toCollection()
          .modify((exercise: Exercise) => {
            exercise.isUnilateral = false
          })
      })
    this.version(13)
      .stores({})
      .upgrade(async (tx) => {
        // Cuatro ejercicios del seed que por definición se hacen lado a lado (Fase 38.1 los
        // dejó a "false" por defecto para todo el catálogo, sin distinguir estos): solo si
        // nadie los ha editado ya (`isCustom`), a partir de ahí es la variante del usuario.
        const ids = ['zancadas', 'curl-concentrado', 'plancha-lateral', 'patada-gluteo-polea']
        for (const id of ids) {
          const existing = await tx.table('exercises').get(id)
          if (existing && !existing.isCustom) {
            await tx.table('exercises').update(id, { isUnilateral: true })
          }
        }
      })

    // Se dispara una única vez, cuando la base de datos se crea por primera vez
    // (a diferencia de comprobar `count() === 0` desde React, esto no tiene condición
    // de carrera con StrictMode montando el efecto dos veces).
    this.on('populate', async () => {
      await this.exercises.bulkAdd(SEED_EXERCISES)
    })
  }
}

export const db = new GymTrackerDB()

/** Actualiza las preferencias; crea la fila con los valores por defecto si aún no existía. */
export async function updateSettings(partial: Partial<Settings>) {
  const updatedCount = await db.settings.update(SETTINGS_ID, partial)
  if (updatedCount === 0) {
    await db.settings.put({ id: SETTINGS_ID, ...DEFAULT_SETTINGS, ...partial })
  }
}

/** Registra una nueva medición de peso corporal (Fase 25.1); nunca sobrescribe una anterior. */
export async function recordBodyWeight(weight: number) {
  const entry: BodyWeightEntry = { id: crypto.randomUUID(), weight, date: Date.now() }
  await db.bodyWeights.add(entry)
  return entry
}

interface ExerciseInput {
  name: string
  muscleGroup: MuscleGroup
  kind: ExerciseKind
  notes?: string
  isBodyweight: boolean
  isUnilateral: boolean
}

export async function createExercise(input: ExerciseInput) {
  const exercise: Exercise = { id: crypto.randomUUID(), isCustom: true, isArchived: false, ...input }
  await db.exercises.add(exercise)
  return exercise
}

/**
 * Edita cualquier ejercicio (también los del catálogo seed). Editar uno del seed lo marca
 * como personalizado: a partir de ahí es "tu" variante, no la de fábrica.
 */
export async function updateExercise(id: string, input: ExerciseInput) {
  await db.exercises.update(id, { ...input, isCustom: true })
}

/** Rutinas (no archivadas de por sí) que incluyen este ejercicio en alguna de sus series. */
export async function findRoutinesUsingExercise(exerciseId: string): Promise<Routine[]> {
  const all = await db.routines.toArray()
  return all.filter((routine) => routine.exercises.some((re) => re.exerciseId === exerciseId))
}

/**
 * Borrado lógico: el ejercicio deja de ofrecerse al construir rutinas, pero las sesiones y PRs
 * que ya lo referencian por `exerciseId` lo siguen mostrando sin problema. Si se pide, también
 * lo quita de las rutinas que lo usaban (para que no queden huecos rotos al editarlas).
 */
export async function archiveExercise(exerciseId: string, removeFromRoutines: boolean) {
  if (removeFromRoutines) {
    const routines = await findRoutinesUsingExercise(exerciseId)
    for (const routine of routines) {
      const withoutExercise = routine.exercises
        .filter((re) => re.exerciseId !== exerciseId)
        .map((re, order) => ({ ...re, order }))
      await db.routines.update(routine.id, {
        exercises: sanitizeSupersets(withoutExercise),
        updatedAt: Date.now(),
      })
    }
  }
  await db.exercises.update(exerciseId, { isArchived: true })
}

export async function restoreExercise(exerciseId: string) {
  await db.exercises.update(exerciseId, { isArchived: false })
}

interface RoutineInput {
  name: string
  exercises: RoutineExercise[]
}

/** El `order` que deja una rutina PRIMERA de la lista (Fase 37.3): el más bajo existente, menos 1. */
async function topRoutineOrder(): Promise<number> {
  const first = await db.routines.orderBy('order').first()
  return (first?.order ?? 0) - 1
}

export async function createRoutine(input: RoutineInput) {
  const now = Date.now()
  const order = await topRoutineOrder()
  const routine: Routine = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, order, ...input }
  await db.routines.add(routine)
  return routine
}

export async function updateRoutine(id: string, input: RoutineInput) {
  await db.routines.update(id, { ...input, updatedAt: Date.now() })
}

export async function deleteRoutine(id: string) {
  await db.routines.delete(id)
}

export async function duplicateRoutine(id: string) {
  const original = await db.routines.get(id)
  if (!original) return
  const now = Date.now()
  const copy: Routine = {
    ...original,
    id: crypto.randomUUID(),
    name: `${original.name} (copia)`,
    createdAt: now,
    updatedAt: now,
    order: await topRoutineOrder(),
  }
  await db.routines.add(copy)
  return copy
}

/** Reordenamiento manual de rutinas (Fase 37.3): reescribe `order` como 0..n-1 según `orderedIds`. */
export async function reorderRoutines(orderedIds: string[]) {
  await db.transaction('rw', db.routines, async () => {
    await Promise.all(orderedIds.map((id, index) => db.routines.update(id, { order: index })))
  })
}

// ---- Fase 30 (MEJORAS-5.md): compartir rutinas entre usuarios --------------------------------

/** Rutinas + solo los ejercicios que usan (Fase 30.1): nunca historial, PRs, ajustes ni peso corporal. */
export async function exportRoutineShare(routineIds: string[]): Promise<RoutineShare> {
  const routines = (await Promise.all(routineIds.map((id) => db.routines.get(id)))).filter(
    (routine): routine is Routine => routine != null,
  )
  const exerciseIds = new Set(routines.flatMap((routine) => routine.exercises.map((re) => re.exerciseId)))
  const exercises = (await Promise.all([...exerciseIds].map((id) => db.exercises.get(id)))).filter(
    (exercise): exercise is Exercise => exercise != null,
  )

  return {
    type: ROUTINE_SHARE_TYPE,
    version: ROUTINE_SHARE_VERSION,
    exportedAt: Date.now(),
    appVersion: __APP_VERSION__,
    routines,
    exercises,
  }
}

/**
 * Importa rutinas + ejercicios de otro usuario sin tocar el historial, los PRs ni el peso
 * corporal del receptor (Fase 30.2): ids nuevos siempre — nunca se reutilizan los del emisor —,
 * y por cada ejercicio del archivo que coincida por nombre con uno ya existente, `resolutions`
 * dice si reutilizarlo o importarlo como copia (por defecto, reutilizar, para no duplicar el
 * catálogo). El plan de colisiones se recalcula aquí, fresco, sobre el catálogo actual del
 * receptor — no el que hubiera al mostrar la vista previa — por si cambió mientras tanto.
 * Atómico: si algo falla a mitad, no queda nada a medio importar.
 */
export async function importRoutineShare(
  data: unknown,
  resolutions: Record<string, ExerciseImportResolution>,
): Promise<{ routinesImported: number; exercisesCreated: number; exercisesReused: number }> {
  const share = parseRoutineShare(data)
  let exercisesCreated = 0
  let exercisesReused = 0

  await db.transaction('rw', db.routines, db.exercises, async () => {
    const existingExercises = await db.exercises.toArray()
    const plan = planExerciseImports(share.exercises, existingExercises)
    const idMap = new Map<string, string>() // id del ejercicio en el archivo del emisor -> id en este dispositivo

    for (const { imported, existingMatch } of plan) {
      const resolution = resolutions[imported.id] ?? 'reuse'
      if (existingMatch && resolution === 'reuse') {
        idMap.set(imported.id, existingMatch.id)
        exercisesReused++
        continue
      }

      const newExercise: Exercise = {
        ...imported,
        id: crypto.randomUUID(),
        name: existingMatch ? `${imported.name} (importado)` : imported.name,
        isCustom: true,
        isArchived: imported.isArchived ?? false,
        isBodyweight: imported.isBodyweight ?? false,
        isUnilateral: imported.isUnilateral ?? false,
      }
      await db.exercises.add(newExercise)
      idMap.set(imported.id, newExercise.id)
      exercisesCreated++
    }

    const now = Date.now()
    // Las importadas se colocan primero (Fase 37.3), como cualquier rutina nueva — conservando
    // el orden relativo entre ellas si se importa más de una a la vez.
    const baseOrder = (await topRoutineOrder()) - (share.routines.length - 1)
    for (const [index, routine] of share.routines.entries()) {
      const newRoutine: Routine = {
        ...routine,
        id: crypto.randomUUID(),
        exercises: routine.exercises.map((re) => ({
          ...re,
          exerciseId: idMap.get(re.exerciseId) ?? re.exerciseId,
        })),
        createdAt: now,
        updatedAt: now,
        order: baseOrder + index,
      }
      await db.routines.add(newRoutine)
    }
  })

  return { routinesImported: share.routines.length, exercisesCreated, exercisesReused }
}

export async function startWorkoutSession(routine: Routine) {
  const now = Date.now()
  const session: WorkoutSession = {
    id: crypto.randomUUID(),
    routineId: routine.id,
    routineName: routine.name,
    date: now,
    startTime: now,
    // Snapshot completo de los objetivos de la rutina en este momento: a partir de aquí la
    // sesión vive su propio plan (Fase 10) y puede divergir de la rutina sin tocarla.
    exercises: routine.exercises.map((re) => ({
      exerciseId: re.exerciseId,
      order: re.order,
      localId: crypto.randomUUID(),
      targetSets: re.targetSets,
      targetReps: re.targetReps,
      targetDurationSeconds: re.targetDurationSeconds,
      targetWeight: re.targetWeight,
      restSeconds: re.restSeconds,
      supersetGroup: re.supersetGroup,
      skipped: false,
      sets: [],
    })),
  }
  await db.sessions.add(session)
  return session
}

/** Añade una serie a la sesión en curso; guardado incremental, no se pierde nada a medias. */
export async function logSet(sessionId: string, exerciseOrder: number, setLog: SetLog) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    const exercise = session?.exercises.find((e) => e.order === exerciseOrder)
    if (!session || !exercise) return
    exercise.sets.push(setLog)
    await db.sessions.put(session)
  })
}

export async function finishWorkoutSession(sessionId: string) {
  await db.sessions.update(sessionId, { endTime: Date.now() })
}

/** Registra en el SetLog el descanso real tomado tras esa serie (natural o saltado). */
export async function recordRestSeconds(
  sessionId: string,
  exerciseOrder: number,
  setNumber: number,
  restSeconds: number,
) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    const exercise = session?.exercises.find((e) => e.order === exerciseOrder)
    const setLog = exercise?.sets.find((s) => s.setNumber === setNumber)
    if (!session || !setLog) return
    setLog.restSeconds = restSeconds
    await db.sessions.put(session)
  })
}

// ---- Fase 10 (MEJORAS.md): control del entreno en vivo ----------------------------------

/**
 * Reordena un ejercicio de la sesión con el de al lado. Solo se permite si NINGUNO de los dos
 * tiene ya series registradas: reordenar algo a medias descuadraría `completedCount` (que es
 * simplemente la suma de series registradas) frente al plan aplanado.
 */
export async function moveSessionExercise(sessionId: string, order: number, direction: -1 | 1) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return
    const index = session.exercises.findIndex((e) => e.order === order)
    const targetIndex = index + direction
    if (index < 0 || targetIndex < 0 || targetIndex >= session.exercises.length) return
    if (session.exercises[index].sets.length > 0 || session.exercises[targetIndex].sets.length > 0) return

    const next = [...session.exercises]
    ;[next[index], next[targetIndex]] = [next[targetIndex], next[index]]
    session.exercises = sanitizeSupersets(next.map((e, i) => ({ ...e, order: i })))
    await db.sessions.put(session)
  })
}

/**
 * Aplica de una vez el resultado de un arrastre (Fase 21.1) sobre el tramo de ejercicios
 * PENDIENTES de la sesión: a diferencia de `moveSessionExercise` (pensado para los botones
 * subir/bajar, un intercambio adyacente cada vez), esto escribe el orden final en una sola
 * escritura al soltar, en vez de ir persistiendo cada cruce intermedio del gesto. Mismo candado
 * de seguridad que los botones: solo reordena huecos sin series registradas, y solo entre ellos
 * mismos (nunca desplaza a un ejercicio ya hecho, actual u omitido).
 */
export async function reorderSessionExercises(sessionId: string, orderedIds: number[]) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return

    const positions = orderedIds.map((order) => session.exercises.findIndex((e) => e.order === order))
    if (positions.some((pos) => pos < 0 || session.exercises[pos].sets.length > 0)) return

    const byOrder = new Map(session.exercises.map((e) => [e.order, e]))
    const reordered = orderedIds.map((order) => byOrder.get(order))
    if (reordered.some((e) => e == null)) return

    const next = [...session.exercises]
    ;[...positions].sort((a, b) => a - b).forEach((pos, i) => {
      next[pos] = reordered[i]!
    })
    session.exercises = sanitizeSupersets(next.map((e, i) => ({ ...e, order: i })))
    await db.sessions.put(session)
  })
}

/**
 * Omite (o deshace omitir) un ejercicio de la sesión: deja de generar pasos del plan a partir
 * de ahora, pero las series que ya tuviera registradas se quedan en el historial tal cual.
 */
export async function setSessionExerciseSkipped(sessionId: string, order: number, skipped: boolean) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    const exercise = session?.exercises.find((e) => e.order === order)
    if (!session || !exercise) return
    exercise.skipped = skipped
    await db.sessions.put(session)
  })
}

/** Añade un ejercicio no previsto al final de la sesión en curso. */
export async function addSessionExercise(sessionId: string, exercise: Exercise) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return
    const entry: SessionExercise = {
      exerciseId: exercise.id,
      order: session.exercises.length,
      localId: crypto.randomUUID(),
      targetSets: 3,
      targetReps: exercise.kind === 'reps' ? 10 : undefined,
      targetDurationSeconds: exercise.kind === 'time' ? 30 : undefined,
      restSeconds: 90,
      skipped: false,
      sets: [],
    }
    session.exercises.push(entry)
    await db.sessions.put(session)
  })
}

/**
 * Sustituye el ejercicio de un hueco de la sesión por otro del catálogo, conservando el hueco.
 * - Si aún no tiene series registradas, o se pide explícitamente `mode: 'carry'`: cambio en el
 *   sitio — el hueco pasa a ser del ejercicio nuevo, con el mismo objetivo y las mismas series
 *   ya hechas (si las había, "arrastradas" al nuevo).
 * - Si ya tiene series y se pide `mode: 'fresh'` (o el tipo de ejercicio no coincide, así que
 *   arrastrar no tendría sentido: las series viejas son peso×reps y el nuevo mide tiempo, o
 *   viceversa): el hueco actual se congela tal cual (se marca omitido, con sus series intactas
 *   como historial) y se inserta uno nuevo justo después, limpio, con el mismo objetivo de
 *   series para el ejercicio nuevo.
 */
export async function substituteSessionExercise(
  sessionId: string,
  order: number,
  newExerciseId: string,
  mode: 'auto' | 'carry' | 'fresh' = 'auto',
) {
  await db.transaction('rw', db.sessions, db.exercises, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return
    const index = session.exercises.findIndex((e) => e.order === order)
    if (index < 0) return
    const current = session.exercises[index]

    const [oldExercise, newExercise] = await Promise.all([
      db.exercises.get(current.exerciseId),
      db.exercises.get(newExerciseId),
    ])
    if (!newExercise) return

    const sameKind = oldExercise?.kind === newExercise.kind
    const hasLoggedSets = current.sets.length > 0
    const effectiveMode: 'carry' | 'fresh' =
      mode === 'auto' ? (hasLoggedSets && sameKind ? 'carry' : 'fresh') : hasLoggedSets && !sameKind ? 'fresh' : mode

    if (!hasLoggedSets || effectiveMode === 'carry') {
      current.exerciseId = newExerciseId
      if (!sameKind) {
        current.targetReps = newExercise.kind === 'reps' ? (current.targetReps ?? 10) : undefined
        current.targetDurationSeconds =
          newExercise.kind === 'time' ? (current.targetDurationSeconds ?? 30) : undefined
      }
    } else {
      current.skipped = true
      const freshEntry: SessionExercise = {
        exerciseId: newExerciseId,
        order: current.order + 1,
        localId: crypto.randomUUID(),
        targetSets: current.targetSets ?? 3,
        targetReps: newExercise.kind === 'reps' ? (current.targetReps ?? 10) : undefined,
        targetDurationSeconds: newExercise.kind === 'time' ? (current.targetDurationSeconds ?? 30) : undefined,
        targetWeight: current.targetWeight,
        restSeconds: current.restSeconds ?? 90,
        supersetGroup: current.supersetGroup,
        skipped: false,
        sets: [],
      }
      session.exercises.splice(index + 1, 0, freshEntry)
    }

    session.exercises = sanitizeSupersets(session.exercises.map((e, i) => ({ ...e, order: i })))
    await db.sessions.put(session)
  })
}

/**
 * Detección en vivo: compara la serie recién completada contra el récord ya cacheado y,
 * si lo mejora, actualiza el caché al momento (para que la siguiente serie de la misma
 * sesión compare contra esta, no contra el estado de antes de empezar a entrenar).
 * Devuelve si ha batido algún récord.
 */
export async function applySetToRecords(exerciseId: string, set: SetLog, kind: ExerciseKind): Promise<boolean> {
  const existing = await db.records.get(exerciseId)
  const candidate = mergeSetIntoBest(existing ?? {}, set, kind)
  if (!recordImproved(existing, candidate)) return false
  await db.records.put({ exerciseId, ...candidate, achievedAt: Date.now() })
  return true
}

/**
 * Anota que este ejercicio ha batido un récord DURANTE esta sesión (Fase 12.1, MEJORAS.md:
 * "PRs conseguidos hoy" en el resumen). Se llama justo cuando `applySetToRecords` detecta la
 * mejora en vivo — no se puede deducir después comparando contra el caché de `records`, porque
 * `applySetToRecords` ya lo deja actualizado al momento; recalcularlo al finalizar siempre
 * encontraría "sin cambios" aunque el PR se haya batido de verdad.
 */
export async function addSessionPr(sessionId: string, exerciseId: string) {
  await db.transaction('rw', db.sessions, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return
    const existing = session.prExerciseIds ?? []
    if (existing.includes(exerciseId)) return
    session.prExerciseIds = [...existing, exerciseId]
    await db.sessions.put(session)
  })
}

/**
 * Recalcula y cachea los récords de TODOS los ejercicios tocados en esta sesión, a partir de
 * TODO el historial de entrenos terminados (no solo esta sesión). Se llama al finalizar cada
 * entreno: es la red de seguridad autoconsistente (Fase 8.1) que corrige cualquier deriva,
 * más que el mecanismo de detección de "PRs de hoy" (eso lo hace `addSessionPr`, en vivo).
 */
export async function recalculateRecordsForSession(sessionId: string): Promise<string[]> {
  const session = await db.sessions.get(sessionId)
  if (!session) return []

  const touchedExerciseIds = new Set(
    session.exercises.filter((e) => e.sets.some((s) => s.completed)).map((e) => e.exerciseId),
  )
  if (touchedExerciseIds.size === 0) return []

  const finishedSessions = await db.sessions.filter((s) => s.endTime !== undefined).toArray()
  const improved: string[] = []

  for (const exerciseId of touchedExerciseIds) {
    const exercise = await db.exercises.get(exerciseId)
    if (!exercise) continue

    const best = computeBestForExercise(finishedSessions, exerciseId, exercise.kind)
    const existing = await db.records.get(exerciseId)
    if (!recordImproved(existing, best)) continue

    await db.records.put({ exerciseId, ...best, achievedAt: Date.now() })
    improved.push(exerciseId)
  }

  return improved
}

// ---- Fase 28.2 (MEJORAS-5.md): logros --------------------------------------------------------

async function computeCurrentAchievements(): Promise<Achievement[]> {
  const [sessions, records, settingsRow] = await Promise.all([
    db.sessions.toArray(),
    db.records.toArray(),
    db.settings.get(SETTINGS_ID),
  ])
  const weeklyGoal = settingsRow?.weeklyGoal ?? DEFAULT_SETTINGS.weeklyGoal ?? 3
  return computeAchievements(sessions, records, weeklyGoal)
}

/** Logros ya conseguidos que todavía no tienen fila en `achievementUnlocks`, y los registra. */
async function catchUpAchievementUnlocks(): Promise<Achievement[]> {
  const [achievements, existingIds] = await Promise.all([
    computeCurrentAchievements(),
    db.achievementUnlocks.toCollection().primaryKeys(),
  ])
  const existing = new Set(existingIds as string[])
  const newlyAchieved = achievements.filter((a) => a.achieved && !existing.has(a.id))
  if (newlyAchieved.length === 0) return []

  // `bulkPut`, no `bulkAdd`: dos llamadas concurrentes a esta función (p. ej. StrictMode montando
  // dos veces el efecto de `App.tsx` que llama a `reconcileAchievementUnlocks()`) pueden calcular
  // el mismo logro como "recién conseguido" antes de que ninguna haya escrito nada — con `bulkAdd`
  // la segunda escritura choca con un `ConstraintError` (clave duplicada); `bulkPut` sencillamente
  // sobrescribe con el mismo valor, sin error.
  await db.achievementUnlocks.bulkPut(
    newlyAchieved.map((a) => ({ id: a.id, achievedAt: a.achievedAt ?? Date.now() })),
  )
  return newlyAchieved
}

/**
 * Pone al día `achievementUnlocks` con los logros ya conseguidos que aún no se hubieran
 * registrado (alta de la app tras esta fase, o tras importar un backup de antes de que
 * existiera este caché), SIN devolver nada para celebrar: son logros de antes, no algo recién
 * conseguido en este momento.
 */
export async function reconcileAchievementUnlocks(): Promise<void> {
  await catchUpAchievementUnlocks()
}

/**
 * Igual que `reconcileAchievementUnlocks`, pero para llamar justo al terminar un entreno (Fase
 * 28.2): devuelve los logros recién conseguidos para poder celebrarlos, como el "¡Nuevo PR!".
 */
export async function unlockNewAchievements(): Promise<Achievement[]> {
  return catchUpAchievementUnlocks()
}

/** Anota en la sesión qué logros se acaban de desbloquear al terminarla, para el resumen. */
export async function setSessionUnlockedAchievements(sessionId: string, achievementIds: string[]) {
  await db.sessions.update(sessionId, { unlockedAchievementIds: achievementIds })
}

/**
 * Recalcula desde cero el récord de un ejercicio a partir del historial ACTUAL, sin comparar
 * con el caché existente (a diferencia de `recalculateRecordsForSession`, que solo puede
 * mejorar porque siempre parte de sesiones ya existentes más la que se acaba de terminar). Se
 * usa tras borrar historial (Fase 18): aquí el récord puede bajar o desaparecer, así que hay
 * que sobrescribir sin más, o borrar la fila si ya no queda ninguna serie que lo sostenga.
 */
async function recalculateRecordForExercise(exerciseId: string) {
  const exercise = await db.exercises.get(exerciseId)
  if (!exercise) {
    await db.records.delete(exerciseId)
    return
  }
  const finishedSessions = await db.sessions.filter((s) => s.endTime !== undefined).toArray()
  const best = computeBestForExercise(finishedSessions, exerciseId, exercise.kind)
  const hasAnyBest = Object.values(best).some((value) => value != null)
  if (hasAnyBest) {
    await db.records.put({ exerciseId, ...best, achievedAt: Date.now() })
  } else {
    await db.records.delete(exerciseId)
  }
}

/**
 * Borra una sesión del historial y recalcula (Fase 18.1) los récords de los ejercicios que
 * tocaba, para no dejar un PR "huérfano" apuntando a una sesión que ya no existe: si esa sesión
 * sostenía el récord, el nuevo mejor puede bajar o desaparecer del todo.
 */
export async function deleteSession(sessionId: string) {
  await db.transaction('rw', db.sessions, db.exercises, db.records, async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return
    const touchedExerciseIds = new Set(
      session.exercises.filter((e) => e.sets.some((s) => s.completed)).map((e) => e.exerciseId),
    )
    await db.sessions.delete(sessionId)
    for (const exerciseId of touchedExerciseIds) {
      await recalculateRecordForExercise(exerciseId)
    }
  })
}

/**
 * "Eliminar" un récord (Fase 18.2) no puede significar borrar la fila sin más: en cuanto se
 * complete otra serie de ese ejercicio (o se recalcule al finalizar cualquier entreno), volvería
 * a aparecer con el mismo valor, porque el PR está cacheado a partir del historial, no es un dato
 * independiente. Así que aquí "eliminar" recomputa esa marca desde las sesiones existentes: si
 * el historial la sigue respaldando, reaparece igual (y de paso sirve para corregir un caché
 * desincronizado); solo desaparece de verdad si ya no queda ninguna serie que la sostenga.
 */
export async function deleteRecord(exerciseId: string) {
  await db.transaction('rw', db.sessions, db.exercises, db.records, async () => {
    await recalculateRecordForExercise(exerciseId)
  })
}

/**
 * Reset de fábrica (Fase 18.4): vacía todas las tablas, vuelve a sembrar el catálogo base de
 * ejercicios (igual que `on('populate')` en una instalación nueva) y deja `settings` sin fila
 * propia, de forma que `useSettings()` cae a `DEFAULT_SETTINGS` igual que en una instalación
 * nueva. Atómico: si algo falla a mitad, la base no queda a medio borrar.
 */
export async function resetAllData() {
  await db.transaction(
    'rw',
    [db.settings, db.exercises, db.routines, db.sessions, db.records, db.bodyWeights, db.achievementUnlocks],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.exercises.clear(),
        db.routines.clear(),
        db.sessions.clear(),
        db.records.clear(),
        db.bodyWeights.clear(),
        db.achievementUnlocks.clear(),
      ])
      await db.exercises.bulkAdd(SEED_EXERCISES)
    },
  )
}

export async function exportBackup(): Promise<Backup> {
  const [exercises, routines, sessions, records, settings, bodyWeights, achievementUnlocks] = await Promise.all([
    db.exercises.toArray(),
    db.routines.toArray(),
    db.sessions.toArray(),
    db.records.toArray(),
    db.settings.toArray(),
    db.bodyWeights.toArray(),
    db.achievementUnlocks.toArray(),
  ])
  return {
    version: BACKUP_VERSION,
    schemaVersion: db.verno,
    appVersion: __APP_VERSION__,
    exportedAt: Date.now(),
    exercises,
    routines,
    sessions,
    records,
    settings,
    bodyWeights,
    achievementUnlocks,
  }
}

/** Registra que se acaba de completar una copia de seguridad, para el recordatorio (Fase 14.5). */
export async function markBackupCompleted() {
  await updateSettings({ lastBackupAt: Date.now() })
}

function validateBackupForImport(data: unknown): Backup {
  if (!isValidBackup(data)) {
    throw new Error('El archivo no tiene el formato de un backup de GymTracker.')
  }
  if (!isBackupSchemaSupported(data, db.verno)) {
    throw new Error(
      `Este backup se exportó desde una versión más nueva de la app (esquema v${getBackupSchemaVersion(data)}, ` +
        `esta tiene v${db.verno}). Actualiza GymTracker antes de importarlo.`,
    )
  }
  return normalizeBackupForCurrentSchema(data)
}

/**
 * Reemplaza TODOS los datos locales por los del backup (modo por defecto, el seguro: vacía
 * antes de restaurar). Atómico: si algo falla a mitad, la transacción entera se deshace y la
 * base no queda a medio importar.
 */
export async function importBackupReplace(data: unknown): Promise<void> {
  const backup = validateBackupForImport(data)

  await db.transaction(
    'rw',
    [db.exercises, db.routines, db.sessions, db.records, db.settings, db.bodyWeights, db.achievementUnlocks],
    async () => {
      await Promise.all([
        db.exercises.clear(),
        db.routines.clear(),
        db.sessions.clear(),
        db.records.clear(),
        db.settings.clear(),
        db.bodyWeights.clear(),
        db.achievementUnlocks.clear(),
      ])
      await Promise.all([
        db.exercises.bulkAdd(backup.exercises),
        db.routines.bulkAdd(backup.routines),
        db.sessions.bulkAdd(backup.sessions),
        db.records.bulkAdd(backup.records),
        db.settings.bulkAdd(backup.settings),
        db.bodyWeights.bulkAdd(backup.bodyWeights ?? []),
        db.achievementUnlocks.bulkAdd(backup.achievementUnlocks ?? []),
      ])
    },
  )
  // Backups de antes de la Fase 28.2 no traen `achievementUnlocks`: registra en silencio los que
  // ya estén conseguidos con los datos recién importados, sin avisar de ellos como "recién conseguidos".
  await reconcileAchievementUnlocks()
}

/** Añade a `table` las filas de `incoming` cuyo `idField` no exista ya (no duplica lo existente). */
async function addMissingById<T>(table: Table<T, string>, incoming: T[], idField: keyof T) {
  const existingIds = new Set(await table.toCollection().primaryKeys())
  const toAdd = incoming.filter((row) => !existingIds.has(row[idField] as unknown as string))
  if (toAdd.length > 0) await table.bulkAdd(toAdd)
}

/**
 * Combina el backup con los datos actuales: añade lo que falte por id, sin duplicar ni tocar lo
 * que ya había. Los ajustes (`settings`) se dejan fuera a propósito — son preferencias de este
 * dispositivo, no algo que tenga sentido "combinar" con las de otro. Atómico, igual que el modo
 * de reemplazo.
 */
export async function importBackupMerge(data: unknown): Promise<void> {
  const backup = validateBackupForImport(data)

  await db.transaction(
    'rw',
    [db.exercises, db.routines, db.sessions, db.records, db.bodyWeights, db.achievementUnlocks],
    async () => {
      await addMissingById(db.exercises, backup.exercises, 'id')
      await addMissingById(db.routines, backup.routines, 'id')
      await addMissingById(db.sessions, backup.sessions, 'id')
      await addMissingById(db.records, backup.records, 'exerciseId')
      await addMissingById(db.bodyWeights, backup.bodyWeights ?? [], 'id')
      await addMissingById(db.achievementUnlocks, backup.achievementUnlocks ?? [], 'id')
    },
  )
  await reconcileAchievementUnlocks()
}
