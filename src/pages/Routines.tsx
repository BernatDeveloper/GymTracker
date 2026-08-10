import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useRoutines } from '../hooks/useRoutines'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useConfirm } from '../hooks/useConfirm'
import { deleteRoutine, duplicateRoutine } from '../db/db'
import { staggerContainer, staggerItem, listItemExit } from '../lib/motion'
import { IconCopy, IconPencil, IconPlus, IconTrash } from '../components/icons'
import type { Routine } from '../types/routine'

export function Routines() {
  const routines = useRoutines()
  const { session, startWorkout } = useActiveWorkout()
  const navigate = useNavigate()
  const confirm = useConfirm()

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

            {/* Fase 20.1: en grid a partes iguales (nunca `ml-auto` + ancho de contenido) para
                que los tres botones quepan siempre, y el texto se oculta bajo ~380px para que
                "Borrar" no se corte en los móviles más estrechos. */}
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
              <Link
                to={`/rutinas/${routine.id}/editar`}
                aria-label="Editar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconPencil className="size-4 shrink-0" />
                <span className="hidden min-[380px]:inline">Editar</span>
              </Link>
              <button
                type="button"
                onClick={() => duplicateRoutine(routine.id)}
                aria-label="Duplicar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconCopy className="size-4 shrink-0" />
                <span className="hidden min-[380px]:inline">Duplicar</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(routine)}
                aria-label="Borrar rutina"
                className="flex items-center justify-center gap-1.5 rounded-full border border-border px-2 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <IconTrash className="size-4 shrink-0" />
                <span className="hidden min-[380px]:inline">Borrar</span>
              </button>
            </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  )
}
