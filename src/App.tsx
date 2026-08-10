import { useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ThemeProvider } from './context/ThemeContext'
import { ConfirmProvider } from './context/ConfirmProvider'
import { ActiveWorkoutProvider } from './context/ActiveWorkoutContext'
import { requestPersistentStorage } from './lib/persistStorage'
import { useNotificationScheduler } from './hooks/useNotificationScheduler'
import { Layout } from './components/Layout'
import { UpdatePrompt } from './components/UpdatePrompt'
import { Home } from './pages/Home'
import { Routines } from './pages/Routines'
import { History } from './pages/History'
import { SessionDetail } from './pages/SessionDetail'
import { Records } from './pages/Records'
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
      { path: 'rutinas/:id/editar', element: <RoutineEditor /> },
      { path: 'entreno', element: <ActiveWorkout /> },
      { path: 'resumen/:id', element: <WorkoutSummary /> },
      { path: 'ejercicios', element: <Exercises /> },
      { path: 'ejercicios/:id', element: <ExerciseDetail /> },
      { path: 'historial', element: <History /> },
      { path: 'historial/:id', element: <SessionDetail /> },
      { path: 'prs', element: <Records /> },
      { path: 'ajustes', element: <Settings /> },
    ],
  },
])

function App() {
  useEffect(() => {
    void requestPersistentStorage()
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
