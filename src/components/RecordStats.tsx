import type { ExerciseKind } from '../types/exercise'
import type { SideRecord } from '../types/record'

/**
 * Marcas de un récord (Fase 38.3): sirve igual para las bilaterales (`PersonalRecord` en sí,
 * que comparte campos con `SideRecord`) que para un lado de un ejercicio unilateral — de ahí
 * que se reutilice en `RecordsSection.tsx` y `ExerciseDetail.tsx`.
 */
export function RecordStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="font-display text-lg tabular-nums">{value}</p>
    </div>
  )
}

export function RecordStatsGrid({ best, kind }: { best: SideRecord | undefined; kind: ExerciseKind }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
      {kind === 'reps' ? (
        <>
          {best?.bestWeight != null && <RecordStat label="Peso máx." value={`${best.bestWeight} kg`} />}
          {best?.bestReps != null && <RecordStat label="Más reps" value={`${best.bestReps}`} />}
          {best?.bestEst1RM != null && <RecordStat label="1RM est." value={`${Math.round(best.bestEst1RM)} kg`} />}
          {best?.bestVolume != null && <RecordStat label="Volumen máx." value={`${best.bestVolume} kg`} />}
        </>
      ) : (
        best?.bestDurationSeconds != null && <RecordStat label="Mejor tiempo" value={`${best.bestDurationSeconds} s`} />
      )}
    </div>
  )
}

/** Un lado de un récord unilateral (Fase 38.3): "sin marca todavía" si ese lado no tiene ninguna. */
export function SideRecordStats({ sideLabel, best, kind }: { sideLabel: string; best: SideRecord | undefined; kind: ExerciseKind }) {
  const hasAny = kind === 'reps' ? best?.bestWeight != null || best?.bestReps != null : best?.bestDurationSeconds != null

  return (
    <div className="rounded-xl bg-surface-2 p-2.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{sideLabel}</p>
      {hasAny ? (
        <div className="mt-1">
          <RecordStatsGrid best={best} kind={kind} />
        </div>
      ) : (
        <p className="mt-1 text-sm text-ink-muted">Sin marca todavía.</p>
      )}
    </div>
  )
}
