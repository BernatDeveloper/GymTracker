import { Link, NavLink, Outlet } from 'react-router-dom'
import { ThemeToggle } from './ThemeToggle'
import { IconDumbbell, IconHistory, IconHome, IconList, IconSettings, IconTrophy } from './icons'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useWorkoutExitGuard } from '../hooks/useWorkoutExitGuard'

// Fase 26.2: "Ejercicios" en la navegación principal para que consultar y gestionar el catálogo
// no dependa de recordar que existe una tarjeta en Inicio.
const NAV_ITEMS = [
  { to: '/', label: 'Inicio', Icon: IconHome, end: true },
  { to: '/rutinas', label: 'Rutinas', Icon: IconDumbbell, end: false },
  { to: '/ejercicios', label: 'Ejercicios', Icon: IconList, end: false },
  { to: '/historial', label: 'Historial', Icon: IconHistory, end: false },
  { to: '/logros', label: 'Logros', Icon: IconTrophy, end: false },
] as const

export function Layout() {
  const { session } = useActiveWorkout()
  useWorkoutExitGuard(Boolean(session))

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex items-center justify-between pb-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))]">
        <Link
          to="/"
          aria-label="Ir a Inicio"
          className="cursor-pointer font-display text-3xl tracking-wide transition-opacity hover:opacity-80"
        >
          GYM<span className="text-accent">TRACKER</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            className="rounded-full border border-border bg-surface p-2.5 text-ink-muted transition-colors hover:text-ink"
          >
            <IconSettings className="size-5" />
          </Link>
        </div>
      </header>

      <main className="flex-1 pb-28 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
        <Outlet />
      </main>

      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      >
        <ul className="flex">
          {NAV_ITEMS.map(({ to, label, Icon, end }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                    isActive ? 'text-accent' : 'text-ink-muted'
                  }`
                }
              >
                <Icon className="size-6" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
