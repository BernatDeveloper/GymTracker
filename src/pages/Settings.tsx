import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  exportBackup,
  importBackupMerge,
  importBackupReplace,
  markBackupCompleted,
  recordBodyWeight,
  resetAllData,
  updateSettings,
} from '../db/db'
import { useSettings } from '../hooks/useSettings'
import { useLatestBodyWeight } from '../hooks/useBodyWeight'
import { useSessions } from '../hooks/useSessions'
import { useConfirm } from '../hooks/useConfirm'
import {
  getNotificationPermission,
  requestNotificationPermission,
  showTestNotification,
  type NotificationPermissionState,
} from '../lib/notifications'
import { getStorageStatus, requestPersistentStorage, type StorageStatus } from '../lib/persistStorage'
import { computeWeeklyStreak } from '../lib/streaks'
import { backupFilename, exportBackupNow } from '../lib/backupExport'
import { canShareJsonFile, shareJsonFile } from '../lib/fileExport'
import { formatBytes, formatRelativeDays } from '../lib/format'
import { ThemeToggle } from '../components/ThemeToggle'
import { Switch } from '../components/Switch'
import { IconBell, IconDownload, IconShare, IconTrash, IconUpload } from '../components/icons'

type Status = { kind: 'idle' } | { kind: 'success'; message: string } | { kind: 'error'; message: string }
type ImportMode = 'replace' | 'merge'

const WARMUP_SETS_MIN = 1
const WARMUP_SETS_MAX = 5
const INCREMENT_STEP_KG = 1.25
const INCREMENT_MIN_KG = 0.5
const WEEKLY_GOAL_MIN = 1
const WEEKLY_GOAL_MAX = 7
const BACKUP_REMINDER_MIN_DAYS = 3
const BACKUP_REMINDER_MAX_DAYS = 60
const TIME_PREP_MIN = 0
const TIME_PREP_MAX = 10

const REMINDER_DAY_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: 'L' },
  { value: 2, label: 'M' },
  { value: 3, label: 'X' },
  { value: 4, label: 'J' },
  { value: 5, label: 'V' },
  { value: 6, label: 'S' },
  { value: 0, label: 'D' },
]

export function Settings() {
  const settings = useSettings()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [permission, setPermission] = useState<NotificationPermissionState>(() => getNotificationPermission())
  const [testSent, setTestSent] = useState(false)
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null)
  const [importMode, setImportMode] = useState<ImportMode>('replace')
  const [canShareBackup] = useState(() => canShareJsonFile('{}', backupFilename()))
  const latestBodyWeight = useLatestBodyWeight()
  const [bodyWeightDraft, setBodyWeightDraft] = useState<number | undefined>(undefined)
  const [bodyWeightSaved, setBodyWeightSaved] = useState(false)
  const sessions = useSessions()

  useEffect(() => {
    void refreshStorageStatus()
  }, [])

  // Sincroniza el borrador con la última medición al cargar y justo después de guardar (crea una
  // fila con `id` nuevo, así que este efecto vuelve a dispararse) — nunca mientras el usuario
  // teclea, porque solo depende del `id` de la medición, no de su valor.
  useEffect(() => {
    setBodyWeightDraft(latestBodyWeight?.weight)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestBodyWeight?.id])

  async function handleSaveBodyWeight() {
    if (bodyWeightDraft == null || bodyWeightDraft <= 0) return
    await recordBodyWeight(bodyWeightDraft)
    setBodyWeightSaved(true)
    setTimeout(() => setBodyWeightSaved(false), 3000)
  }

  async function refreshStorageStatus() {
    setStorageStatus(await getStorageStatus())
  }

  async function handleRequestPersistence() {
    await requestPersistentStorage()
    await refreshStorageStatus()
  }

  // Reacciona si el usuario cambia el permiso desde los ajustes del navegador mientras la app
  // está abierta (p. ej. lo revoca desde el candado de la barra de direcciones). La Permissions
  // API usa su propio vocabulario ('granted' | 'denied' | 'prompt'), distinto del de
  // `Notification.permission` ('granted' | 'denied' | 'default'): hay que traducir 'prompt' a
  // 'default' o ningún bloque de la UI de abajo coincidiría con ese estado.
  useEffect(() => {
    if (!navigator.permissions?.query) return
    let subscription: PermissionStatus | undefined
    const toPermissionState = (state: PermissionState): NotificationPermissionState =>
      state === 'prompt' ? 'default' : state

    navigator.permissions
      .query({ name: 'notifications' as PermissionName })
      .then((result) => {
        subscription = result
        setPermission(toPermissionState(result.state))
        result.onchange = () => setPermission(toPermissionState(result.state))
      })
      .catch(() => {
        // Safari y algunos navegadores no exponen 'notifications' en la Permissions API: nos
        // quedamos con el valor leído al montar, sin reactividad extra.
      })
    return () => {
      if (subscription) subscription.onchange = null
    }
  }, [])

  async function handleEnableNotifications() {
    const result = await requestNotificationPermission()
    setPermission(result)
  }

  async function handleTestNotification() {
    await showTestNotification()
    setTestSent(true)
    setTimeout(() => setTestSent(false), 3000)
  }

  /**
   * Cambiar el objetivo semanal pide confirmación (Fase 27): al bajarlo, para no renunciar a la
   * exigencia sin querer; al subirlo, para no comprometerse de más de un toque accidental — y,
   * cuando de verdad haría que la racha actual dejara de contar (`computeWeeklyStreak` exige
   * `weeklyGoal` sesiones/semana, así que solo SUBIR el objetivo puede tirar semanas ya válidas
   * por debajo del nuevo umbral), lo dice explícitamente en vez de solo la confirmación genérica.
   * Si el valor no cambia de verdad (ya está en el límite min/max), no se pregunta nada.
   */
  async function handleWeeklyGoalChange(direction: -1 | 1) {
    const current = settings.weeklyGoal ?? 3
    const next =
      direction === -1 ? Math.max(WEEKLY_GOAL_MIN, current - 1) : Math.min(WEEKLY_GOAL_MAX, current + 1)
    if (next === current) return

    const dayWord = (n: number) => `día${n === 1 ? '' : 's'}`
    const weekWord = (n: number) => `semana${n === 1 ? '' : 's'}`
    const streak = sessions ? computeWeeklyStreak(sessions, current) : 0

    if (direction === -1) {
      const confirmed = await confirm({
        title: 'Reducir objetivo semanal',
        message:
          streak > 0
            ? `Vas a bajar tu objetivo a ${next} ${dayWord(next)} por semana. No pierdes tu racha de ${streak} ${weekWord(streak)} al bajarlo, pero asegúrate de que es lo que quieres.`
            : `¿Seguro que quieres bajar tu objetivo a ${next} ${dayWord(next)} por semana?`,
        confirmText: 'Bajar objetivo',
      })
      if (!confirmed) return
    } else {
      const streakAfter = sessions ? computeWeeklyStreak(sessions, next) : 0
      const breaksStreak = streak > 0 && streakAfter < streak
      const confirmed = await confirm({
        title: 'Subir objetivo semanal',
        message: breaksStreak
          ? `¿Seguro? Vas a subir tu objetivo a ${next} ${dayWord(next)}. Con el nuevo objetivo dejarías de contar tu racha actual de ${streak} ${weekWord(streak)}.`
          : `¿Seguro? Vas a subir tu objetivo a ${next} ${dayWord(next)}.`,
        confirmText: 'Subir objetivo',
      })
      if (!confirmed) return
    }

    await updateSettings({ weeklyGoal: next })
  }

  function toggleReminderDay(day: number) {
    const current = settings.reminderDays ?? []
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort()
    void updateSettings({ reminderDays: next })
  }

  async function buildBackupJson() {
    const backup = await exportBackup()
    return JSON.stringify(backup, null, 2)
  }

  async function handleExport() {
    const saved = await exportBackupNow()
    if (!saved) return // el usuario canceló el diálogo de guardado
    setStatus({ kind: 'success', message: 'Datos exportados.' })
  }

  async function handleShare() {
    const json = await buildBackupJson()
    try {
      await shareJsonFile(json, backupFilename())
      await markBackupCompleted()
      setStatus({ kind: 'success', message: 'Copia compartida.' })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return // cuadro de compartir cancelado
      setStatus({ kind: 'error', message: 'No se pudo compartir la copia.' })
    }
  }

  function handleImportClick(mode: ImportMode) {
    setImportMode(mode)
    fileInputRef.current?.click()
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const confirmed = await confirm({
      title: importMode === 'replace' ? 'Reemplazar datos' : 'Importar datos',
      message:
        importMode === 'replace'
          ? 'Esto reemplazará todos tus datos actuales (rutinas, entrenos, récords) por los del archivo. ¿Continuar?'
          : 'Esto añadirá al archivo lo que falte de tus datos actuales, sin borrar nada. ¿Continuar?',
      confirmText: importMode === 'replace' ? 'Reemplazar' : 'Importar',
      tone: importMode === 'replace' ? 'destructive' : 'normal',
    })
    if (!confirmed) return

    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (importMode === 'replace') {
        await importBackupReplace(data)
      } else {
        await importBackupMerge(data)
      }
      setStatus({ kind: 'success', message: 'Datos importados correctamente.' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'El archivo no es un backup válido de GymTracker.'
      setStatus({ kind: 'error', message })
    }
  }

  function scrollToBackupSection() {
    document.getElementById('backup-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Doble confirmación destructiva (Fase 18.4): la primera recuerda exportar antes de seguir, la
  // segunda obliga a leer que no hay vuelta atrás. Solo tras las dos se borra de verdad.
  async function handleReset() {
    const firstStep = await confirm({
      title: 'Restablecer todo',
      message:
        'Esto borrará todas tus rutinas, entrenos y récords, y restaurará los ajustes de fábrica. ' +
        'Exporta una copia antes si quieres conservar tus datos.',
      confirmText: 'Continuar',
      cancelText: 'Cancelar',
      tone: 'destructive',
    })
    if (!firstStep) return

    const secondStep = await confirm({
      title: '¿Seguro del todo?',
      message: 'Se borrará todo y no se puede deshacer.',
      confirmText: 'Restablecer todo',
      cancelText: 'Cancelar',
      tone: 'destructive',
    })
    if (!secondStep) return

    await resetAllData()
    navigate('/')
  }

  return (
    <div className="flex flex-col gap-5 py-6">
      <p className="font-display text-3xl">Ajustes</p>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Tema</p>
        <p className="text-sm text-ink-muted">Claro, oscuro o según el sistema</p>
        <div className="mt-3">
          <ThemeToggle />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Objetivo semanal</p>
        <p className="text-sm text-ink-muted">Entrenos por semana para la racha y el progreso en Inicio</p>
        <div className="mt-3 flex items-center justify-between pl-1">
          <span className="text-xs text-ink-muted">Entrenos / semana</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Menos entrenos por semana"
              onClick={() => handleWeeklyGoalChange(-1)}
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              −
            </button>
            <span className="w-4 text-center font-display text-lg tabular-nums">{settings.weeklyGoal}</span>
            <button
              type="button"
              aria-label="Más entrenos por semana"
              onClick={() => handleWeeklyGoalChange(1)}
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              +
            </button>
          </div>
        </div>
      </section>

      {/* Fase 31.4: control propio en vez del teclado numérico del entreno (NumberField) — ese
          está pensado para su tarjeta compacta de dos columnas en la sesión en vivo, no para ir
          suelto junto a un botón "Guardar"; aquí desentonaba (± y pasos descolocados). */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Peso corporal</p>
        <p className="text-sm text-ink-muted">
          Se usa como carga base en los ejercicios de peso corporal (dominadas, fondos…). Cada
          actualización queda en el historial.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5 focus-within:outline-2 focus-within:outline-accent">
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              value={bodyWeightDraft ?? ''}
              onChange={(event) => setBodyWeightDraft(event.target.value === '' ? undefined : Number(event.target.value))}
              placeholder="0"
              aria-label="Peso corporal"
              className="w-full min-w-0 bg-transparent text-ink tabular-nums outline-none"
            />
            <span className="shrink-0 text-sm text-ink-muted">kg</span>
          </div>
          <button
            type="button"
            onClick={handleSaveBodyWeight}
            disabled={bodyWeightDraft == null || bodyWeightDraft <= 0 || bodyWeightDraft === latestBodyWeight?.weight}
            className="shrink-0 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            {bodyWeightSaved ? 'Guardado' : 'Guardar'}
          </button>
        </div>
        {latestBodyWeight && (
          <p className="mt-2 text-xs text-ink-muted">
            Última actualización: {formatRelativeDays(latestBodyWeight.date)}.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Asistencia inteligente</p>
        <p className="text-sm text-ink-muted">Sugerencias opcionales al empezar cada ejercicio</p>

        <div className="mt-3 flex flex-col gap-4">
          <Switch
            checked={settings.warmupEnabled ?? false}
            onChange={(checked) => updateSettings({ warmupEnabled: checked })}
            label="Rampa de calentamiento"
            description="Series de aproximación por porcentajes antes de las efectivas"
          />
          {settings.warmupEnabled && (
            <div className="flex items-center justify-between pl-1">
              <span className="text-xs text-ink-muted">Series de rampa</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Menos series de rampa"
                  onClick={() =>
                    updateSettings({ warmupSets: Math.max(WARMUP_SETS_MIN, (settings.warmupSets ?? 3) - 1) })
                  }
                  className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
                >
                  −
                </button>
                <span className="w-4 text-center font-display text-lg tabular-nums">{settings.warmupSets}</span>
                <button
                  type="button"
                  aria-label="Más series de rampa"
                  onClick={() =>
                    updateSettings({ warmupSets: Math.min(WARMUP_SETS_MAX, (settings.warmupSets ?? 3) + 1) })
                  }
                  className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <Switch
            checked={settings.progressionEnabled ?? false}
            onChange={(checked) => updateSettings({ progressionEnabled: checked })}
            label="Sugerencia de progresión"
            description="Avisa cuando toca subir peso, sin cambiarlo nunca por su cuenta"
          />
          {settings.progressionEnabled && (
            <div className="flex items-center justify-between pl-1">
              <span className="text-xs text-ink-muted">Incremento sugerido</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Menos incremento"
                  onClick={() =>
                    updateSettings({
                      progressionIncrementKg: Math.max(
                        INCREMENT_MIN_KG,
                        (settings.progressionIncrementKg ?? 2.5) - INCREMENT_STEP_KG,
                      ),
                    })
                  }
                  className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
                >
                  −
                </button>
                <span className="w-14 text-center font-display text-lg tabular-nums">
                  {settings.progressionIncrementKg} kg
                </span>
                <button
                  type="button"
                  aria-label="Más incremento"
                  onClick={() =>
                    updateSettings({
                      progressionIncrementKg: (settings.progressionIncrementKg ?? 2.5) + INCREMENT_STEP_KG,
                    })
                  }
                  className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
                >
                  +
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Cronómetro de ejercicios por tiempo</p>
        <p className="text-sm text-ink-muted">
          Cuenta atrás para prepararte al pulsar "Empezar", antes de que arranque el cronómetro
        </p>
        <div className="mt-3 flex items-center justify-between pl-1">
          <span className="text-xs text-ink-muted">
            {(settings.timePrepCountdownSeconds ?? 3) === 0
              ? 'Desactivada'
              : `${settings.timePrepCountdownSeconds ?? 3} s de preparación`}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Menos segundos de preparación"
              onClick={() =>
                updateSettings({
                  timePrepCountdownSeconds: Math.max(
                    TIME_PREP_MIN,
                    (settings.timePrepCountdownSeconds ?? 3) - 1,
                  ),
                })
              }
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              −
            </button>
            <span className="w-4 text-center font-display text-lg tabular-nums">
              {settings.timePrepCountdownSeconds ?? 3}
            </span>
            <button
              type="button"
              aria-label="Más segundos de preparación"
              onClick={() =>
                updateSettings({
                  timePrepCountdownSeconds: Math.min(
                    TIME_PREP_MAX,
                    (settings.timePrepCountdownSeconds ?? 3) + 1,
                  ),
                })
              }
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              +
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center gap-2">
          <IconBell className="size-5 text-ink-muted" />
          <p className="font-medium">Notificaciones</p>
        </div>

        {permission === 'unsupported' && (
          <p className="mt-2 text-sm text-ink-muted">
            Este navegador no admite notificaciones. El cronómetro sigue avisando con sonido y
            vibración mientras la app esté abierta.
          </p>
        )}

        {permission === 'denied' && (
          <p className="mt-2 text-sm text-ink-muted">
            Las notificaciones están bloqueadas para GymTracker. Actívalas desde los ajustes de
            notificaciones del navegador o del sistema si quieres recibir avisos.
          </p>
        )}

        {permission === 'default' && (
          <>
            <p className="mt-2 text-sm text-ink-muted">
              Avisa del fin del descanso, de tu recordatorio de entreno y si estás a punto de
              perder la racha.
            </p>
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-[0.98]"
            >
              <IconBell className="size-4" />
              Activar notificaciones
            </button>
          </>
        )}

        {permission === 'granted' && (
          <div className="mt-3 flex flex-col gap-4">
            <Switch
              checked={settings.notifyRestEnd ?? true}
              onChange={(checked) => updateSettings({ notifyRestEnd: checked })}
              label="Aviso de fin de descanso"
              description="Complementa el sonido y la vibración cuando la pantalla está apagada"
            />

            <Switch
              checked={settings.reminderEnabled ?? false}
              onChange={(checked) => updateSettings({ reminderEnabled: checked })}
              label="Recordatorio de entreno"
              description="Un aviso en los días y la hora que elijas"
            />
            {settings.reminderEnabled && (
              <div className="flex flex-col gap-3 pl-1">
                <div className="flex items-center justify-between gap-2">
                  {REMINDER_DAY_OPTIONS.map((day) => {
                    const active = (settings.reminderDays ?? []).includes(day.value)
                    return (
                      <button
                        key={day.value}
                        type="button"
                        aria-pressed={active}
                        aria-label={`Recordar ${day.label}`}
                        onClick={() => toggleReminderDay(day.value)}
                        className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                          active ? 'bg-accent text-accent-ink' : 'border border-border text-ink-muted'
                        }`}
                      >
                        {day.label}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-ink-muted">Hora</span>
                  <input
                    type="time"
                    value={settings.reminderTime ?? '18:00'}
                    onChange={(event) => updateSettings({ reminderTime: event.target.value })}
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-accent"
                  />
                </div>
              </div>
            )}

            <Switch
              checked={settings.streakNudgeEnabled ?? true}
              onChange={(checked) => updateSettings({ streakNudgeEnabled: checked })}
              label="Aviso si voy a perder la racha"
              description="Un empujón amable cuando quedan pocos días para cumplir el objetivo semanal"
            />

            <button
              type="button"
              onClick={handleTestNotification}
              className="rounded-xl border border-border py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              {testSent ? 'Notificación enviada' : 'Enviar notificación de prueba'}
            </button>
          </div>
        )}

        <p className="mt-4 text-xs text-ink-muted">
          En iPhone (Safari) las notificaciones solo funcionan con la app instalada en la
          pantalla de inicio, y no hay vibración. El recordatorio de entreno y el aviso de racha
          se comprueban mientras tienes la app abierta: sin un servidor propio, la web no puede
          despertarla para avisar si llevas tiempo sin abrirla.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Seguridad de datos</p>
        <p className="text-sm text-ink-muted">
          Protege del borrado automático por falta de espacio. No protege de que limpies los
          datos del navegador o desinstales la app — para eso está la copia de seguridad de
          abajo.
        </p>

        {storageStatus && (
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-muted">Datos protegidos</span>
              <span className="text-sm font-medium tabular-nums">
                {storageStatus.supported ? (storageStatus.persisted ? 'Sí' : 'No') : 'No disponible'}
              </span>
            </div>
            {storageStatus.quotaBytes !== undefined && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink-muted">Espacio usado</span>
                <span className="text-sm font-medium tabular-nums">
                  {formatBytes(storageStatus.usageBytes)} / {formatBytes(storageStatus.quotaBytes)}
                </span>
              </div>
            )}
            {storageStatus.supported && !storageStatus.persisted && (
              <button
                type="button"
                onClick={handleRequestPersistence}
                className="rounded-xl border border-border py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
              >
                Proteger almacenamiento
              </button>
            )}
          </div>
        )}
      </section>

      <section id="backup-section" className="scroll-mt-4 rounded-2xl border border-border bg-surface p-4">
        <p className="font-medium">Copia de seguridad</p>
        <p className="text-sm text-ink-muted">
          Tus datos viven solo en este dispositivo. Exporta un JSON de vez en cuando para no
          perderlos. Última copia: {formatRelativeDays(settings.lastBackupAt)}.
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            <IconDownload className="size-4" />
            Exportar datos (JSON)
          </button>
          {canShareBackup && (
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              <IconShare className="size-4" />
              Compartir copia (Drive, correo…)
            </button>
          )}
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={() => handleImportClick('replace')}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              <IconUpload className="size-4" />
              Reemplazar todo
            </button>
            <button
              type="button"
              onClick={() => handleImportClick('merge')}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              <IconUpload className="size-4" />
              Combinar
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            // La copia compartida (Fase 24.2) llega como `.txt`/`text/plain` porque Chromium no
            // deja compartir `application/json`; el selector debe admitir ambos para poder
            // reimportar tanto un backup descargado como uno recibido por Drive/correo/WhatsApp.
            accept="application/json,.json,text/plain,.txt"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <span className="text-xs text-ink-muted">Avisar tras (días sin copia)</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Menos días para el aviso"
              onClick={() =>
                updateSettings({
                  backupReminderDays: Math.max(BACKUP_REMINDER_MIN_DAYS, (settings.backupReminderDays ?? 14) - 1),
                })
              }
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              −
            </button>
            <span className="w-6 text-center font-display text-lg tabular-nums">{settings.backupReminderDays}</span>
            <button
              type="button"
              aria-label="Más días para el aviso"
              onClick={() =>
                updateSettings({
                  backupReminderDays: Math.min(BACKUP_REMINDER_MAX_DAYS, (settings.backupReminderDays ?? 14) + 1),
                })
              }
              className="flex size-8 items-center justify-center rounded-full border border-border text-ink"
            >
              +
            </button>
          </div>
        </div>

        {status.kind !== 'idle' && (
          <p className={`mt-3 text-sm ${status.kind === 'error' ? 'text-accent' : 'text-ink-muted'}`}>
            {status.message}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-danger/40 bg-surface p-4">
        <p className="font-medium text-danger">Zona de peligro</p>
        <p className="text-sm text-ink-muted">
          Borra rutinas, entrenos, récords y ajustes, y vuelve al estado inicial de la app.{' '}
          <button
            type="button"
            onClick={scrollToBackupSection}
            className="underline decoration-dotted underline-offset-4 hover:text-ink"
          >
            Exporta una copia antes
          </button>{' '}
          si quieres conservar tus datos.
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-danger py-2.5 text-sm font-semibold text-danger-ink transition-transform active:scale-[0.98]"
        >
          <IconTrash className="size-4" />
          Restablecer todo
        </button>
      </section>
    </div>
  )
}
