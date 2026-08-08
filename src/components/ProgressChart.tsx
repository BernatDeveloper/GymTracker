import { useEffect, useState } from 'react'
import { formatDateShort } from '../lib/format'

export interface ChartPoint {
  date: number
  value: number
}

interface ProgressChartProps {
  title: string
  unit: string
  points: ChartPoint[]
  formatValue?: (value: number) => string
}

const WIDTH = 300
const HEIGHT = 130
const PAD_X = 14
const PAD_Y = 22

export function ProgressChart({ title, unit, points, formatValue = String }: ProgressChartProps) {
  const [selected, setSelected] = useState(points.length - 1)

  // `points` llega vacío mientras las sesiones aún se están cargando (useLiveQuery async);
  // cuando aparecen datos hay que volver a apuntar al último punto, no quedarse en -1.
  useEffect(() => {
    setSelected(points.length - 1)
  }, [points.length])

  const activeIndex = Math.max(0, Math.min(selected, points.length - 1))
  const active = points[activeIndex]

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-4">
        <p className="text-sm font-medium text-ink-muted">{title}</p>
        <p className="mt-3 text-sm text-ink-muted">Todavía no hay datos. Se irá rellenando con tus entrenos.</p>
      </div>
    )
  }

  if (points.length === 1) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-4">
        <p className="text-sm font-medium text-ink-muted">{title}</p>
        <p className="mt-1 font-display text-4xl tabular-nums">
          {formatValue(points[0].value)} <span className="text-lg text-ink-muted">{unit}</span>
        </p>
        <p className="mt-1 text-xs text-ink-muted">Hace falta más de un entreno para ver la evolución.</p>
      </div>
    )
  }

  const values = points.map((p) => p.value)
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const valueRange = maxValue - minValue || 1
  const xStep = (WIDTH - PAD_X * 2) / (points.length - 1)

  const coords = points.map((point, i) => ({
    x: PAD_X + i * xStep,
    y: HEIGHT - PAD_Y - ((point.value - minValue) / valueRange) * (HEIGHT - PAD_Y * 2),
    point,
  }))

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
  const activeCoord = coords[activeIndex]
  const labelAboveTop = activeCoord.y < PAD_Y + 10

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink-muted">{title}</p>
        <div className="text-right">
          <p className="font-display text-xl tabular-nums">
            {formatValue(active.value)} <span className="text-sm text-ink-muted">{unit}</span>
          </p>
          <p className="text-xs text-ink-muted">{formatDateShort(active.date)}</p>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 w-full touch-none"
        role="img"
        aria-label={`${title}: evolución de ${formatValue(points[0].value)} a ${formatValue(points[points.length - 1].value)} ${unit}`}
      >
        <line
          x1={PAD_X}
          x2={WIDTH - PAD_X}
          y1={HEIGHT - PAD_Y}
          y2={HEIGHT - PAD_Y}
          className="stroke-border"
          strokeWidth={1}
        />

        <path d={linePath} className="fill-none stroke-accent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

        {coords.map((c, i) => (
          <g key={c.point.date}>
            <circle
              cx={c.x}
              cy={c.y}
              r={4}
              className={i === activeIndex ? 'fill-accent stroke-surface' : 'fill-accent/60 stroke-surface'}
              strokeWidth={2}
            />
            {/* diana táctil más grande que el punto visible, cómoda con el pulgar */}
            <circle
              cx={c.x}
              cy={c.y}
              r={12}
              className="cursor-pointer fill-transparent"
              onClick={() => setSelected(i)}
            />
          </g>
        ))}

        <text
          x={Math.min(Math.max(activeCoord.x, PAD_X + 18), WIDTH - PAD_X - 18)}
          y={labelAboveTop ? activeCoord.y + 16 : activeCoord.y - 10}
          textAnchor="middle"
          className="fill-ink font-display text-[11px] tabular-nums"
        >
          {formatValue(active.value)}
        </text>
      </svg>

      <div className="flex justify-between text-xs text-ink-muted">
        <span>{formatDateShort(points[0].date)}</span>
        <span>{formatDateShort(points[points.length - 1].date)}</span>
      </div>
    </div>
  )
}
