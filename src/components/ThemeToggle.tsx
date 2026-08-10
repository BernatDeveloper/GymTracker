import { useTheme } from '../hooks/useTheme'
import { IconMonitor, IconMoon, IconSun } from './icons'
import type { Theme } from '../types/settings'

const ORDER: Theme[] = ['light', 'dark', 'system']

const CONFIG: Record<Theme, { label: string; Icon: typeof IconSun }> = {
  light: { label: 'Claro', Icon: IconSun },
  dark: { label: 'Oscuro', Icon: IconMoon },
  system: { label: 'Sistema', Icon: IconMonitor },
}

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
      // Fase 20.2: por debajo de ~500px solo el icono (el texto ocupa espacio que escasea en
      // pantallas estrechas); el `aria-label` de arriba ya cubre la accesibilidad en ambos casos.
      className="flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-2.5 py-2 text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 min-[500px]:px-3"
    >
      <Icon className="size-5 shrink-0" />
      <span className="hidden text-sm font-medium min-[500px]:inline">{label}</span>
    </button>
  )
}
