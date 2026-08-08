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
      className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95"
    >
      <Icon className="size-5" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  )
}
