import { useContext } from 'react'
import { ActiveWorkoutContext } from '../context/active-workout-context'

export function useActiveWorkout() {
  const ctx = useContext(ActiveWorkoutContext)
  if (!ctx) throw new Error('useActiveWorkout debe usarse dentro de <ActiveWorkoutProvider>')
  return ctx
}
