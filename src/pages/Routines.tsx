import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useRoutines } from '../hooks/useRoutines'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useConfirm } from '../hooks/useConfirm'
import { deleteRoutine, duplicateRoutine, exportRoutineShare } from '../db/db'
import { shareOrDownloadJsonFile } from '../lib/fileExport'
import { slugify } from '../lib/slug'
import { staggerContainer, staggerItem, listItemExit } from '../lib/motion'
import { IconCopy, IconDownload, IconPencil, IconPlus, IconShare, IconTrash, IconUpload } from '../components/icons'
import type { Routine } from '../types/routine'

const ALL_ROUTINES_ID = 'all'

function routineShareFilename(label: string) {
  return `gymtracker-rutina-${slugify(label, 'rutina')}-${new Date().toISOString().slice(0, 10)}.json`
}

export function Routines() {
  const routines = useRoutines()
  const { session, startWorkout } = useActiveWorkout()
  const navigate = useNavigate()
  const confirm = useConfirm()
  // Fase 31.5: también sirve de guarda contra reentradas — mientras haya un id aquí, los botones
  // de compartir están `disabled`, así que solo puede haber una exportación en curso a la vez.
  const [sharingId, setSharingId] = useState<string | null>(null)

  async function handleStart(routine: Routine) {
    if (session) return
    await startWorkout(routine)
    navigate('/entreno')
  }

  async function handleDelete(routine: Routine) {
    const confirmed = await confirm({
      title: 'Borrar rutina',
      message: `¿Borrar la rutina "${routine.name}"? Esta acción no se puede deshacer.`,
      confirmText: 'Borrar',
      tone: 'destructive',
    })
    if (confirmed) await deleteRoutine(routine.id)
  }

  async function handleShare(routine: Routine) {
    if (sharingId) return
    setSharingId(routine.id)
    try {
      const share = await exportRoutineShare([routine.id])
      const json = JSON.stringify(share, null, 2)
      await shareOrDownloadJsonFile(json, routineShareFilename(routine.name), `Rutina de GymTracker — ${routine.name}`)
    } finally {
      setSharingId(null)
    }
  }

  /** Fase 31.2: mismo formato y lógica que compartir una rutina — solo cambia qué ids se exportan. */
  async function handleShareAll() {
    if (sharingId || !routines || routines.length === 0) return
    setSharingId(ALL_ROUTINES_ID)
    try {
      const share = await exportRoutineShare(routines.map((routine) => routine.id))
      const json = JSON.stringify(share, null, 2)
      await shareOrDownloadJsonFile(json, routineShareFilename('todas'), 'Rutinas de GymTracker')
    } finally {
      setSharingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-3xl">Rutinas</p>
        <Link
          to="/rutinas/nueva"
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-transform active:scale-95"
        >
          <IconPlus className="size-4" />
          Nueva
        </Link>
      </div>

      {/* Fase 31.1: texto explícito ("Importar rutinas" a secas no se entendía como icono solo) —
          traer rutinas de otro usuario/archivo, no crear una nueva. */}
      <div className="flex gap-2">
        <Link
          to="/rutinas/importar"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <IconUpload className="size-4 shrink-0" />
          Importar rutinas
        </Link>
        {routines && routines.length > 0 && (
          <button
            type="button"
            onClick={handleShareAll}
            disabled={sharingId === ALL_ROUTINES_ID}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
          >
            <IconDownload className="size-4 shrink-0" />
            {sharingId === ALL_ROUTINES_ID ? 'Exportando…' : 'Exportar todas'}
          </button>
        )}
      </div>

      {session && (
        <Link
          to="/entreno"
          className="flex items-center justify-between rounded-2xl border border-accent bg-accent/10 p-4"
        >
          <div>
            <p className="text-sm font-medium text-accent">Entreno en curso</p>
            <p className="font-medium">{session.routineName}</p>
          </div>
          <span aria-hidden="true" className="text-accent">
            Continuar →
          </span>
        </Link>
      )}

      {routines?.length === 0 && (
        <p className="py-16 text-center text-sm text-ink-muted">
          Todavía no tienes rutinas. Crea la primera para empezar a entrenar.
        </p>
      )}

      <motion.ul
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3"
      >
        <AnimatePresence mode="popLayout">
          {routines?.map((routine) => (
            <motion.li
              key={routine.id}
              layout
              variants={staggerItem}
              exit={listItemExit}
              className="rounded-2xl border border-border bg-surface p-4"
            >
            <Link to={`/rutinas/${routine.id}/editar`} className="block">
              <p className="font-display text-2xl">{routine.name}</p>
              {routine.description && <p className="text-sm text-ink-muted">{routine.description}</p>}
              <p className="mt-1 text-sm text-ink-muted">
                {routine.exercises.length} ejercicio{routine.exercises.length === 1 ? '' : 's'}
              </p>
            </Link>

            <button
              type="button"
              onClick={() => handleStart(routine)}
              disabled={Boolean(session)}
              title={session ? 'Termina tu entreno actual primero' : undefined}
              className="mt-3 w-full rounded-2xl bg-accent py-2.5 text-sm font-semibold text-accent-ink transition-transform active:scale-95 disabled:opacity-40"
            >
              Empezar entreno
            </button>

            {/* Fase 20.1/30.1/31.9: en grid a partes iguales (nunca `ml-auto` + ancho de
                contenido). Con 4 acciones, en dos filas de 2 hasta que haya sitio de sobra para
                una sola fila (probado visualmente 320-540px: a 420px ya cabían, pero muy justo —
                480px deja margen real y evita que se amontonen antes de reorganizarse). */}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 min-[480px]:grid-cols-4">
              <Link
                to={`/rutinas/${routine.id}/editar`}
                aria-label="Editar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconPencil className="size-4 shrink-0" />
                <span>Editar</span>
              </Link>
              <button
                type="button"
                onClick={() => duplicateRoutine(routine.id)}
                aria-label="Duplicar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconCopy className="size-4 shrink-0" />
                <span>Duplicar</span>
              </button>
              <button
                type="button"
                onClick={() => handleShare(routine)}
                disabled={sharingId === routine.id}
                aria-label="Compartir rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
              >
                <IconShare className="size-4 shrink-0" />
                <span>{sharingId === routine.id ? 'Compartiendo…' : 'Compartir'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(routine)}
                aria-label="Borrar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconTrash className="size-4 shrink-0" />
                <span>Borrar</span>
              </button>
            </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  )
}
