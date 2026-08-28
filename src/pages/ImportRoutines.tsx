import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExercises } from '../hooks/useExercises'
import { importRoutineShare } from '../db/db'
import { parseRoutineShare, planExerciseImports, type ExerciseImportResolution } from '../lib/routineShare'
import { IconArrowLeft, IconUpload } from '../components/icons'
import type { RoutineShare } from '../types/routineShare'

type Status = { kind: 'idle' } | { kind: 'error'; message: string }

/**
 * Importar rutinas de otro usuario (Fase 30.2): elegir archivo -> vista previa con las
 * colisiones de nombre de ejercicio ya resueltas (por defecto, reutilizar) -> confirmar. El
 * plan de colisiones se recalcula al vuelo contra el catálogo actual (`useExercises`, live
 * query) solo para esta vista previa; `importRoutineShare` lo vuelve a calcular fresco al
 * confirmar, por si el catálogo cambió mientras tanto.
 */
export function ImportRoutines() {
  const navigate = useNavigate()
  const allExercises = useExercises({ includeArchived: true })
  const [share, setShare] = useState<RoutineShare | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, ExerciseImportResolution>>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [importing, setImporting] = useState(false)

  const plan = share && allExercises ? planExerciseImports(share.exercises, allExercises) : []
  const collisions = plan.filter((item) => item.existingMatch != null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setStatus({ kind: 'idle' })
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      setShare(parseRoutineShare(data))
      setResolutions({})
    } catch (error) {
      const message = error instanceof Error ? error.message : 'El archivo no es un archivo de rutinas válido.'
      setStatus({ kind: 'error', message })
    }
  }

  function setResolutionForAll(resolution: ExerciseImportResolution) {
    const next: Record<string, ExerciseImportResolution> = {}
    for (const item of collisions) next[item.imported.id] = resolution
    setResolutions(next)
  }

  function setResolutionFor(exerciseId: string, resolution: ExerciseImportResolution) {
    setResolutions((prev) => ({ ...prev, [exerciseId]: resolution }))
  }

  async function handleConfirm() {
    if (!share) return
    setImporting(true)
    try {
      await importRoutineShare(share, resolutions)
      navigate('/rutinas')
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'No se pudo importar el archivo.' })
      setImporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 py-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/rutinas')}
          aria-label="Volver a rutinas"
          className="rounded-full p-2 text-ink-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft className="size-5" />
        </button>
        <p className="font-display text-2xl">Importar rutinas</p>
      </div>

      {!share ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="text-sm text-ink-muted">
            Elige un archivo de rutinas compartido desde otro dispositivo (recibido por Drive, correo o
            WhatsApp). No toca tu historial, tus récords ni tu peso corporal.
          </p>
          <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-[0.98]">
            <IconUpload className="size-4" />
            Elegir archivo
            <input
              type="file"
              accept="application/json,.json,text/plain,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-sm font-medium text-ink-muted">
              {share.routines.length} rutina{share.routines.length === 1 ? '' : 's'} en el archivo
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {share.routines.map((routine) => (
                <li key={routine.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{routine.name}</span>
                  <span className="text-ink-muted">
                    {routine.exercises.length} ejercicio{routine.exercises.length === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {collisions.length > 0 && (
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-sm font-medium text-ink-muted">
                {collisions.length} ejercicio{collisions.length === 1 ? '' : 's'} ya {collisions.length === 1 ? 'existe' : 'existen'} en
                tu catálogo
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setResolutionForAll('reuse')}
                  className="flex-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Reutilizar todos
                </button>
                <button
                  type="button"
                  onClick={() => setResolutionForAll('copy')}
                  className="flex-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Importar todos como copia
                </button>
              </div>

              <ul className="mt-3 flex flex-col gap-3">
                {collisions.map(({ imported }) => {
                  const resolution = resolutions[imported.id] ?? 'reuse'
                  return (
                    <li key={imported.id} className="flex flex-col gap-1.5 border-t border-border pt-3">
                      <p className="text-sm font-medium">{imported.name}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setResolutionFor(imported.id, 'reuse')}
                          aria-pressed={resolution === 'reuse'}
                          className={`flex-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            resolution === 'reuse'
                              ? 'border-accent bg-accent text-accent-ink'
                              : 'border-border text-ink-muted'
                          }`}
                        >
                          Reutilizar el existente
                        </button>
                        <button
                          type="button"
                          onClick={() => setResolutionFor(imported.id, 'copy')}
                          aria-pressed={resolution === 'copy'}
                          className={`flex-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            resolution === 'copy'
                              ? 'border-accent bg-accent text-accent-ink'
                              : 'border-border text-ink-muted'
                          }`}
                        >
                          Importar como copia
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={importing}
              className="rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {importing
                ? 'Importando…'
                : `Importar ${share.routines.length} rutina${share.routines.length === 1 ? '' : 's'}`}
            </button>
            <button
              type="button"
              onClick={() => setShare(null)}
              disabled={importing}
              className="rounded-2xl border border-border py-3 text-sm font-semibold text-ink-muted transition-colors hover:text-ink disabled:opacity-50"
            >
              Elegir otro archivo
            </button>
          </div>
        </>
      )}

      {status.kind === 'error' && <p className="text-sm text-danger">{status.message}</p>}
    </div>
  )
}
