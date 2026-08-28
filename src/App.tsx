import { useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ThemeProvider } from './context/ThemeContext'
import { ConfirmProvider } from './context/ConfirmProvider'
import { ActiveWorkoutProvider } from './context/ActiveWorkoutContext'
import { requestPersistentStorage } from './lib/persistStorage'
import { reconcileAchievementUnlocks } from './db/db'
import { useNotificationScheduler } from './hooks/useNotificationScheduler'
import { Layout } from './components/Layout'
import { UpdatePrompt } from './components/UpdatePrompt'
import { Home } from './pages/Home'
import { Routines } from './pages/Routines'
import { ImportRoutines } from './pages/ImportRoutines'
import { History } from './pages/History'
import { SessionDetail } from './pages/SessionDetail'
import { Achievements } from './pages/Achievements'
import { Exercises } from './pages/Exercises'
import { ExerciseDetail } from './pages/ExerciseDetail'
import { RoutineEditor } from './pages/RoutineEditor'
import { ActiveWorkout } from './pages/ActiveWorkout'
import { WorkoutSummary } from './pages/WorkoutSummary'
import { Settings } from './pages/Settings'

// Data router (en vez de <BrowserRouter>/<Routes>) porque `useWorkoutExitGuard` necesita
// `useBlocker`, que solo funciona con un data router.
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'rutinas', element: <Routines /> },
      { path: 'rutinas/nueva', element: <RoutineEditor /> },
      { path: 'rutinas/importar', element: <ImportRoutines /> },
      { path: 'rutinas/:id/editar', element: <RoutineEditor /> },
      { path: 'entreno', element: <ActiveWorkout /> },
      { path: 'resumen/:id', element: <WorkoutSummary /> },
      { path: 'ejercicios', element: <Exercises /> },
      { path: 'ejercicios/:id', element: <ExerciseDetail /> },
      { path: 'historial', element: <History /> },
      { path: 'historial/:id', element: <SessionDetail /> },
      { path: 'logros', element: <Achievements /> },
      { path: 'ajustes', element: <Settings /> },
    ],
  },
])

function App() {
  useEffect(() => {
    void requestPersistentStorage()
    // Fase 28.2: registra en silencio los logros ya conseguidos que aún no tuvieran fecha
    // guardada (primer arranque tras esta fase, o tras importar un backup antiguo) — no avisa de
    // ellos, solo los pone al día para que a partir de ahora "recién conseguido" sea de verdad.
    void reconcileAchievementUnlocks()
  }, [])
  useNotificationScheduler()

  return (
    // reducedMotion="user" (Fase 21): toda animación de Framer Motion de la app respeta
    // `prefers-reduced-motion` automáticamente, sin repetir la comprobación en cada componente.
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ConfirmProvider>
          <ActiveWorkoutProvider>
            <RouterProvider router={router} />
            <UpdatePrompt />
          </ActiveWorkoutProvider>
        </ConfirmProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
