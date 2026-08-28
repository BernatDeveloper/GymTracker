import { useState, type ReactNode } from 'react'
import type { DragControls } from 'framer-motion'
import { Sheet } from './Sheet'
import { NumericKeypad } from './NumericKeypad'
import { IconChevronDown, IconChevronUp, IconGripVertical, IconTrash } from './icons'
import type { Exercise } from '../types/exercise'
import type { RoutineExercise } from '../types/routine'

const REST_PRESETS = [60, 90, 120, 180]

interface RoutineExerciseRowProps {
  routineExercise: RoutineExercise
  exercise: Exercise | undefined
  position: number
  isFirst: boolean
  isLast: boolean
  onChange: (patch: Partial<RoutineExercise>) => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  showLinkToggle: boolean
  linked: boolean
  onToggleLink: () => void
  showRestField: boolean
  restValue: number
  onRestChange: (seconds: number) => void
  /** Fase 21.1: control de arrastre del `Reorder.Item` padre; el asa lo activa a mano para que
   * el resto de la fila (botones, campos) siga respondiendo a toques normales. */
  dragControls: DragControls
}

export function RoutineExerciseRow({
  routineExercise,
  exercise,
  position,
  isFirst,
  isLast,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  showLinkToggle,
  linked,
  onToggleLink,
  showRestField,
  restValue,
  onRestChange,
  dragControls,
}: RoutineExerciseRowProps) {
  const kind = exercise?.kind ?? 'reps'

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <button
            type="button"
            aria-label="Arrastrar para reordenar"
            onPointerDown={(event) => dragControls.start(event)}
            className="cursor-grab touch-none rounded-lg p-1 text-ink-muted active:cursor-grabbing"
          >
            <IconGripVertical className="size-4" />
          </button>
          <span className="font-display text-xl text-ink-muted tabular-nums">{position}</span>
          <p className="font-medium">{exercise?.name ?? 'Ejercicio'}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton label="Subir" onClick={onMoveUp} disabled={isFirst}>
            <IconChevronUp className="size-4" />
          </IconButton>
          <IconButton label="Bajar" onClick={onMoveDown} disabled={isLast}>
            <IconChevronDown className="size-4" />
          </IconButton>
          <IconButton label="Quitar ejercicio" onClick={onRemove}>
            <IconTrash className="size-4" />
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Field label="Series">
          <NumberInput
            label="Series"
            value={routineExercise.targetSets}
            min={1}
            onChange={(value) => onChange({ targetSets: value })}
          />
        </Field>

        {kind === 'reps' ? (
          <Field label="Reps">
            <NumberInput
              label="Reps"
              value={routineExercise.targetReps ?? 0}
              min={0}
              onChange={(value) => onChange({ targetReps: value })}
            />
          </Field>
        ) : (
          <Field label="Duración (s)">
            <NumberInput
              label="Duración (s)"
              value={routineExercise.targetDurationSeconds ?? 0}
              min={0}
              allowDecimal
              onChange={(value) => onChange({ targetDurationSeconds: value })}
            />
          </Field>
        )}

        <Field label={exercise?.isBodyweight ? 'Extra (kg)' : 'Peso (kg)'}>
          <NumberInput
            label={exercise?.isBodyweight ? 'Extra (kg)' : 'Peso (kg)'}
            value={routineExercise.targetWeight ?? 0}
            min={0}
            allowDecimal
            onChange={(value) => onChange({ targetWeight: value || undefined })}
          />
        </Field>
      </div>

      {showRestField ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink-muted">Descanso (s)</span>
          <div className="flex flex-wrap items-center gap-2">
            <NumberInput
              label="Descanso (s)"
              value={restValue}
              min={0}
              allowDecimal
              onChange={onRestChange}
              className="w-20"
            />
            <div className="flex gap-1.5">
              {REST_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onRestChange(preset)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    restValue === preset
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-border text-ink-muted'
                  }`}
                >
                  {preset}s
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">Sin descanso — continúa en la superserie</p>
      )}

      {showLinkToggle && (
        <label className="flex items-center gap-2 text-sm font-medium text-ink-muted">
          <input
            type="checkbox"
            checked={linked}
            onChange={onToggleLink}
            className="size-4 accent-accent"
          />
          Unir con el siguiente en superserie
        </label>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
      {label}
      {children}
    </label>
  )
}

/**
 * Mismo mecanismo que el teclado numérico del entreno (Fase 9.2): un tap abre el teclado propio
 * en una hoja, nunca el teclado nativo del móvil (Fase 16.1).
 */
function NumberInput({
  label,
  value,
  onChange,
  min = 0,
  allowDecimal = false,
  className = '',
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  allowDecimal?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')

  function openKeypad() {
    setDraft('')
    setOpen(true)
  }

  function confirmKeypad() {
    if (draft !== '' && draft !== '.') {
      const parsed = Number(draft)
      if (!Number.isNaN(parsed)) onChange(Math.max(min, parsed))
    }
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={openKeypad}
        className={`rounded-xl border border-border bg-canvas px-3 py-2 text-center text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-accent ${className}`}
      >
        {value || '0'}
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <div className="flex flex-col gap-4">
          <p className="text-center font-display text-6xl tabular-nums">{draft || '0'}</p>
          <NumericKeypad value={draft} onChange={setDraft} allowDecimal={allowDecimal} />
          <button
            type="button"
            onClick={confirmKeypad}
            className="rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98]"
          >
            Listo
          </button>
        </div>
      </Sheet>
    </>
  )
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg p-1.5 text-ink-muted transition-colors hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  )
}
