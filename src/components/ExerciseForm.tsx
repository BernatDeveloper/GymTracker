import { useId, useState, type FormEvent } from 'react'
import { createExercise, updateExercise } from '../db/db'
import { EXERCISE_KINDS, MUSCLE_GROUPS } from '../lib/exerciseLabels'
import { Switch } from './Switch'
import type { Exercise, ExerciseKind, MuscleGroup } from '../types/exercise'

interface ExerciseFormProps {
  /** Si se pasa, el formulario edita este ejercicio en vez de crear uno nuevo. */
  exercise?: Exercise
  /**
   * Grupo muscular con el que arrancar un ejercicio NUEVO (Fase 37.4): p. ej. el filtro activo en
   * la pantalla de Ejercicios, para no obligar a re-elegirlo si ya se estaba filtrando por él.
   * Se ignora al editar (`exercise` manda) y el usuario puede cambiarlo igualmente.
   */
  initialMuscleGroup?: MuscleGroup
  /** Recibe el ejercicio creado/editado, para que quien abrió el formulario pueda usarlo al momento
   * (p. ej. seleccionarlo directamente desde el buscador de ejercicios, Fase 26.2). */
  onSaved: (exercise: Exercise) => void
}

export function ExerciseForm({ exercise, initialMuscleGroup, onSaved }: ExerciseFormProps) {
  const isEditing = Boolean(exercise)
  const [name, setName] = useState(exercise?.name ?? '')
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>(exercise?.muscleGroup ?? initialMuscleGroup ?? 'pecho')
  const [kind, setKind] = useState<ExerciseKind>(exercise?.kind ?? 'reps')
  const [isBodyweight, setIsBodyweight] = useState(exercise?.isBodyweight ?? false)
  const [isUnilateral, setIsUnilateral] = useState(exercise?.isUnilateral ?? false)
  const [notes, setNotes] = useState(exercise?.notes ?? '')
  const [submitting, setSubmitting] = useState(false)
  const nameId = useId()
  const groupId = useId()
  const notesId = useId()

  function handleKindChange(next: ExerciseKind) {
    setKind(next)
    // "Peso corporal" es un concepto de peso × reps: no tiene sentido para un ejercicio por
    // tiempo, así que cambiar a "Tiempo" lo desactiva en vez de dejar un estado incoherente.
    if (next === 'time') setIsBodyweight(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    // React repropaga los eventos de un portal por el árbol de componentes, no por el del DOM
    // (Fase 26.2): este formulario puede vivir dentro de `ExercisePickerSheet`, que a su vez
    // puede estar anidado en el `<form>` de "Nueva rutina". Sin cortar la propagación aquí, este
    // submit también dispara el `onSubmit` de ese formulario exterior y guarda la rutina a medias.
    event.stopPropagation()
    const trimmedName = name.trim()
    if (!trimmedName) return

    setSubmitting(true)
    const input = { name: trimmedName, muscleGroup, kind, notes: notes.trim() || undefined, isBodyweight, isUnilateral }
    let saved: Exercise
    if (exercise) {
      await updateExercise(exercise.id, input)
      saved = { ...exercise, ...input, isCustom: true }
    } else {
      saved = await createExercise(input)
    }
    setSubmitting(false)
    onSaved(saved)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {isEditing && !exercise?.isCustom && (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-ink-muted">
          Es un ejercicio del catálogo. Si lo guardas, queda como tu propia variante personalizada.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm font-medium text-ink-muted">
          Nombre
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          placeholder="p. ej. Press inclinado con barra"
          className="rounded-xl border border-border bg-canvas px-3 py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={groupId} className="text-sm font-medium text-ink-muted">
          Grupo muscular
        </label>
        <select
          id={groupId}
          value={muscleGroup}
          onChange={(event) => setMuscleGroup(event.target.value as MuscleGroup)}
          className="rounded-xl border border-border bg-canvas px-3 py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          {MUSCLE_GROUPS.map((group) => (
            <option key={group.value} value={group.value}>
              {group.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm font-medium text-ink-muted">Tipo</legend>
        <div className="flex gap-2">
          {EXERCISE_KINDS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleKindChange(option.value)}
              aria-pressed={kind === option.value}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                kind === option.value
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-border bg-canvas text-ink-muted'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Fase 38.1: "unilateral" vale para los dos tipos (reps y tiempo), "peso corporal" solo
          para reps — cuando ambos caben, comparten una única caja para no repetir el borde. */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-canvas px-3 py-2.5">
        {kind === 'reps' && (
          <Switch
            checked={isBodyweight}
            onChange={setIsBodyweight}
            label="Ejercicio de peso corporal"
            description="La carga base es tu peso corporal, con lastre o asistencia opcionales (p. ej. dominadas)"
          />
        )}
        <Switch
          checked={isUnilateral}
          onChange={setIsUnilateral}
          label="Ejercicio unilateral (por lados)"
          description="Registra izquierda y derecha por separado (p. ej. remo a una mano, zancadas)"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className="text-sm font-medium text-ink-muted">
          Notas <span className="font-normal">(opcional)</span>
        </label>
        <textarea
          id={notesId}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          className="resize-none rounded-xl border border-border bg-canvas px-3 py-2.5 text-ink focus-visible:outline-2 focus-visible:outline-accent"
        />
      </div>

      <button
        type="submit"
        disabled={submitting || !name.trim()}
        className="mt-1 w-full rounded-2xl bg-accent py-3 text-base font-semibold text-accent-ink transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {isEditing ? 'Guardar cambios' : 'Crear ejercicio'}
      </button>
    </form>
  )
}
