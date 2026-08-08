import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { db, SETTINGS_ID, updateSettings } from '../db/db'
import type { Theme } from '../types/settings'
import { ThemeContext } from './theme-context'

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(resolved: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', resolved === 'dark')

  // El color de la barra del navegador sigue el tema REAL de la app (incluida la elección
  // manual del usuario), no solo `prefers-color-scheme`. Se lee de la misma variable CSS que
  // pinta el fondo, para que nunca se desincronicen.
  const canvasColor = getComputedStyle(document.documentElement).getPropertyValue('--gt-canvas').trim()
  if (canvasColor) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvasColor)
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(getSystemTheme)

  // Preferencia guardada en Dexie (si existe) sobreescribe el valor inicial 'system'.
  useEffect(() => {
    let cancelled = false
    db.settings.get(SETTINGS_ID).then((row) => {
      if (!cancelled && row?.theme) setThemeState(row.theme)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const update = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      setResolvedTheme(resolved)
      applyTheme(resolved)
    }

    update()

    if (theme === 'system') {
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    void updateSettings({ theme: next })
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
