import type { Exercise } from '../types/exercise'

/** Catálogo inicial: ejercicios comunes por grupo muscular. Se siembra una sola vez. */
export const SEED_EXERCISES: Exercise[] = [
  // Pecho
  { id: 'press-banca', name: 'Press banca', muscleGroup: 'pecho', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'press-inclinado-mancuernas',
    name: 'Press inclinado con mancuernas',
    muscleGroup: 'pecho',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  {
    id: 'aperturas-mancuernas',
    name: 'Aperturas con mancuernas',
    muscleGroup: 'pecho',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  { id: 'fondos-paralelas', name: 'Fondos en paralelas', muscleGroup: 'pecho', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'press-banca-mancuernas', name: 'Press banca con mancuernas', muscleGroup: 'pecho', kind: 'reps', isCustom: false, isArchived: false },

  // Espalda
  { id: 'dominadas', name: 'Dominadas', muscleGroup: 'espalda', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'remo-barra', name: 'Remo con barra', muscleGroup: 'espalda', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'jalon-al-pecho', name: 'Jalón al pecho', muscleGroup: 'espalda', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'remo-mancuerna-una-mano',
    name: 'Remo con mancuerna a una mano',
    muscleGroup: 'espalda',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  { id: 'peso-muerto', name: 'Peso muerto', muscleGroup: 'espalda', kind: 'reps', isCustom: false, isArchived: false },

  // Pierna
  { id: 'sentadilla', name: 'Sentadilla', muscleGroup: 'pierna', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'prensa-piernas', name: 'Prensa de piernas', muscleGroup: 'pierna', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'zancadas', name: 'Zancadas', muscleGroup: 'pierna', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'peso-muerto-rumano', name: 'Peso muerto rumano', muscleGroup: 'pierna', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'extension-cuadriceps',
    name: 'Extensión de cuádriceps',
    muscleGroup: 'pierna',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  { id: 'curl-femoral', name: 'Curl femoral', muscleGroup: 'pierna', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'elevacion-gemelos',
    name: 'Elevación de gemelos',
    muscleGroup: 'pierna',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },

  // Hombro
  { id: 'press-militar', name: 'Press militar', muscleGroup: 'hombro', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'elevaciones-laterales',
    name: 'Elevaciones laterales',
    muscleGroup: 'hombro',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  {
    id: 'elevaciones-frontales',
    name: 'Elevaciones frontales',
    muscleGroup: 'hombro',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  { id: 'pajaros', name: 'Pájaros (remo posterior)', muscleGroup: 'hombro', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'press-arnold', name: 'Press Arnold', muscleGroup: 'hombro', kind: 'reps', isCustom: false, isArchived: false },

  // Bíceps
  { id: 'curl-barra', name: 'Curl con barra', muscleGroup: 'biceps', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'curl-martillo', name: 'Curl martillo', muscleGroup: 'biceps', kind: 'reps', isCustom: false, isArchived: false },
  { id: 'curl-concentrado', name: 'Curl concentrado', muscleGroup: 'biceps', kind: 'reps', isCustom: false, isArchived: false },

  // Tríceps
  { id: 'press-frances', name: 'Press francés', muscleGroup: 'triceps', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'extension-triceps-polea',
    name: 'Extensión de tríceps en polea',
    muscleGroup: 'triceps',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  {
    id: 'fondos-triceps-banco',
    name: 'Fondos de tríceps en banco',
    muscleGroup: 'triceps',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },

  // Core
  { id: 'plancha', name: 'Plancha', muscleGroup: 'core', kind: 'time', isCustom: false, isArchived: false },
  { id: 'plancha-lateral', name: 'Plancha lateral', muscleGroup: 'core', kind: 'time', isCustom: false, isArchived: false },
  { id: 'mountain-climbers', name: 'Mountain climbers', muscleGroup: 'core', kind: 'time', isCustom: false, isArchived: false },
  { id: 'crunch-abdominal', name: 'Crunch abdominal', muscleGroup: 'core', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'elevacion-piernas',
    name: 'Elevación de piernas',
    muscleGroup: 'core',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },
  { id: 'rueda-abdominal', name: 'Rueda abdominal', muscleGroup: 'core', kind: 'reps', isCustom: false, isArchived: false },

  // Glúteo
  { id: 'hip-thrust', name: 'Hip thrust', muscleGroup: 'gluteo', kind: 'reps', isCustom: false, isArchived: false },
  {
    id: 'patada-gluteo-polea',
    name: 'Patada de glúteo en polea',
    muscleGroup: 'gluteo',
    kind: 'reps',
    isCustom: false,
    isArchived: false,
  },

  // Cardio
  { id: 'carrera-continua', name: 'Carrera continua', muscleGroup: 'cardio', kind: 'time', isCustom: false, isArchived: false },
  { id: 'bicicleta-estatica', name: 'Bicicleta estática', muscleGroup: 'cardio', kind: 'time', isCustom: false, isArchived: false },
  { id: 'saltar-la-comba', name: 'Saltar la comba', muscleGroup: 'cardio', kind: 'time', isCustom: false, isArchived: false },
  { id: 'burpees', name: 'Burpees', muscleGroup: 'cardio', kind: 'reps', isCustom: false, isArchived: false },

  // Otro
  { id: 'farmers-walk', name: "Farmer's walk", muscleGroup: 'otro', kind: 'time', isCustom: false, isArchived: false },
  { id: 'estiramientos', name: 'Estiramientos', muscleGroup: 'otro', kind: 'time', isCustom: false, isArchived: false },
]
