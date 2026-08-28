import type { CSSProperties } from 'react'
import type { WorkoutSession } from '../../types/session'
import type { Exercise, MuscleGroup } from '../../types/exercise'
import type { PersonalRecord } from '../../types/record'
import type { SessionComparison } from '../../lib/workoutStats'
import { describeSet } from '../../lib/workoutStats'
import { MUSCLE_GROUP_LABELS } from '../../lib/exerciseLabels'
import { formatDate, formatDurationMinutes } from '../../lib/format'
import { PDF_COLORS as C } from '../../lib/pdf/pdfPalette'

export interface WorkoutPdfData {
  session: WorkoutSession
  exercisesById: Map<string, Exercise>
  volume: number
  minutes: number | null
  avgRest: number | null
  muscleBreakdown: { muscleGroup: MuscleGroup; volume: number }[]
  prRecords: PersonalRecord[]
  comparison: SessionComparison | null
}

/** Ancho fijo (px CSS) del documento capturado, independiente del viewport de quien lo genera. */
export const PDF_CONTENT_WIDTH = 760

const displayFont: CSSProperties = { fontFamily: 'Teko, sans-serif', letterSpacing: '0.01em' }
const sansFont: CSSProperties = { fontFamily: 'Inter, system-ui, sans-serif' }

const card: CSSProperties = {
  background: C.surface,
  border: `1px solid ${C.border}`,
  borderRadius: 20,
  padding: 20,
}

const tile: CSSProperties = {
  background: C.surface2,
  borderRadius: 16,
  padding: 16,
  textAlign: 'center',
  flex: 1,
}

const label: CSSProperties = { ...sansFont, fontSize: 13, color: C.inkMuted, margin: 0 }

/**
 * Contenido imprimible del entreno (Fase 29): cada `data-pdf-block` se captura y se coloca por
 * separado en el PDF (ver `lib/pdf/generateWorkoutPdf.ts`), para poder saltar de página entre
 * bloques enteros sin cortar nunca uno a la mitad.
 */
export function WorkoutPdfLayout({ data, generatedAt }: { data: WorkoutPdfData; generatedAt: number }) {
  const { session, exercisesById, volume, minutes, avgRest, muscleBreakdown, prRecords, comparison } = data
  const maxMuscleVolume = muscleBreakdown[0]?.volume ?? 0
  const exerciseEntries = session.exercises.filter((e) => e.sets.length > 0)

  return (
    <div style={{ ...sansFont, width: PDF_CONTENT_WIDTH, background: C.canvas, color: C.ink, padding: 24 }}>
      <div data-pdf-block style={{ ...card, textAlign: 'center' }}>
        <p style={{ ...sansFont, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', color: C.accent, margin: 0 }}>
          ENTRENO COMPLETADO
        </p>
        <p style={{ ...displayFont, fontSize: 44, margin: '4px 0 0', color: C.ink }}>{session.routineName}</p>
        <p style={{ ...label, margin: '2px 0 0' }}>{formatDate(session.date)}</p>
      </div>

      <div data-pdf-block style={{ ...card, marginTop: 16, textAlign: 'center', borderColor: C.accent }}>
        <p style={label}>Volumen total</p>
        <p style={{ ...displayFont, fontSize: 56, color: C.accent, margin: '2px 0' }}>
          {volume.toLocaleString('es-ES')}
        </p>
        <p style={label}>kg levantados</p>
      </div>

      <div data-pdf-block style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <div style={tile}>
          <p style={{ ...displayFont, fontSize: 30, margin: 0 }}>{minutes != null ? formatDurationMinutes(minutes) : '—'}</p>
          <p style={label}>Duración</p>
        </div>
        <div style={tile}>
          <p style={{ ...displayFont, fontSize: 30, margin: 0 }}>{avgRest != null ? `${avgRest}s` : '—'}</p>
          <p style={label}>Descanso medio</p>
        </div>
      </div>

      {muscleBreakdown.length > 0 && (
        <div data-pdf-block style={{ ...card, marginTop: 16 }}>
          <p style={{ ...sansFont, fontSize: 14, fontWeight: 600, color: C.inkMuted, margin: '0 0 12px' }}>
            Volumen por grupo muscular
          </p>
          {muscleBreakdown.map(({ muscleGroup, volume: groupVolume }) => (
            <div key={muscleGroup} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span>{MUSCLE_GROUP_LABELS[muscleGroup]}</span>
                <span style={{ color: C.inkMuted }}>{groupVolume.toLocaleString('es-ES')} kg</span>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: C.surface2, marginTop: 4 }}>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: C.accent,
                    width: `${(groupVolume / maxMuscleVolume) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {prRecords.length > 0 && (
        <div data-pdf-block style={{ ...card, marginTop: 16, background: '#fff4f1', borderColor: C.accent }}>
          <p style={{ ...displayFont, fontSize: 22, color: C.accent, margin: '0 0 8px' }}>PRs de este entreno</p>
          {prRecords.map((record) => (
            <div key={record.exerciseId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '4px 0' }}>
              <span>{exercisesById.get(record.exerciseId)?.name ?? 'Ejercicio'}</span>
              <span style={{ fontWeight: 600 }}>
                {record.bestWeight != null
                  ? `${record.bestWeight} kg`
                  : record.bestDurationSeconds != null
                    ? `${record.bestDurationSeconds} s`
                    : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {comparison && (
        <div data-pdf-block style={{ ...card, marginTop: 16 }}>
          <p style={{ ...sansFont, fontSize: 14, fontWeight: 600, color: C.inkMuted, margin: '0 0 8px' }}>
            Comparado con la vez anterior
          </p>
          <p style={{ fontSize: 14, margin: '4px 0' }}>
            Volumen: {comparison.volumeDelta >= 0 ? '+' : ''}
            {comparison.volumeDelta.toLocaleString('es-ES')} kg
          </p>
          {comparison.durationDeltaMinutes != null && (
            <p style={{ fontSize: 14, margin: '4px 0' }}>
              Duración: {comparison.durationDeltaMinutes >= 0 ? '+' : ''}
              {comparison.durationDeltaMinutes} min
            </p>
          )}
          {comparison.weightIncreases.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <p style={{ fontSize: 14, color: C.inkMuted, margin: 0 }}>Has subido peso en:</p>
              {comparison.weightIncreases.map((increase) => (
                <p key={increase.exerciseId} style={{ fontSize: 14, margin: '2px 0' }}>
                  {exercisesById.get(increase.exerciseId)?.name ?? 'Ejercicio'}: {increase.from} kg → {increase.to} kg
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {exerciseEntries.map((sessionExercise) => {
        const exercise = exercisesById.get(sessionExercise.exerciseId)
        return (
          <div key={sessionExercise.order} data-pdf-block style={{ ...card, marginTop: 16 }}>
            <p style={{ ...sansFont, fontSize: 16, fontWeight: 600, margin: '0 0 10px' }}>
              {exercise?.name ?? 'Ejercicio'}
            </p>
            {sessionExercise.sets.map((set, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 14,
                  padding: '5px 0',
                  borderTop: index === 0 ? 'none' : `1px solid ${C.border}`,
                }}
              >
                <span style={{ color: C.inkMuted }}>{set.warmup ? 'Calentamiento' : `Serie ${set.setNumber}`}</span>
                <span>
                  {describeSet(set, exercise?.kind ?? 'reps')}
                  {set.restSeconds != null && (
                    <span style={{ color: C.inkMuted }}> · {set.restSeconds}s descanso</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )
      })}

      <div data-pdf-block style={{ marginTop: 20, padding: '2px 0 6px', textAlign: 'center' }}>
        <p style={{ ...sansFont, fontSize: 11, lineHeight: 1.6, color: C.inkMuted, margin: 0 }}>
          Generado con GYMTRACKER · {formatDate(generatedAt)}
        </p>
      </div>
    </div>
  )
}
