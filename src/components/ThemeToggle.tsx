import { useTheme } from '../hooks/useTheme'
import { IconMonitor, IconMoon, IconSun } from './icons'
import type { Theme } from '../types/settings'

const ORDER: Theme[] = ['light', 'dark', 'system']

const CONFIG: Record<Theme, { label: string; Icon: typeof IconSun }> = {
  light: { label: 'Claro', Icon: IconSun },
  dark: { label: 'Oscuro', Icon: IconMoon },
  system: { label: 'Sistema', Icon: IconMonitor },
}

/**
 * Fase 34.4: vive solo en Ajustes (ya no hay selector de tema en el menú principal) como una
 * fila de ancho completo, con el nombre del tema a la izquierda y el icono a la derecha —
 * `flex-wrap` manda el icono a su propia línea si en algún ancho no cupieran los dos.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { label, Icon } = CONFIG[theme]

  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Tema: ${label}. Pulsa para cambiar.`}
      className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-ink transition-colors hover:bg-surface-2 active:scale-[0.99]"
    >
      <span className="text-sm font-medium">{label}</span>
      <Icon className="size-5 shrink-0 text-ink-muted" />
    </button>
  )
}
