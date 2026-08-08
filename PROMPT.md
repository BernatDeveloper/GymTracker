# Prompt de construcción — GymTracker PWA

> Copia y pega este prompt en tu asistente de código (Claude Code, Cursor, Copilot Chat…).
> Está pensado para ejecutarse por fases: pídele que haga una fase, la revisas, y pasas a la siguiente.

---

## Contexto para el asistente

Eres un desarrollador senior de frontend. Vamos a construir **GymTracker**, una **PWA instalable y offline-first** para usar en el móvil durante los entrenamientos de gimnasio. Todo el estado se guarda **en local** (sin backend). El usuario debe poder:

1. Crear y guardar **rutinas** (p. ej. "Día Push", "Día Pierna") con sus ejercicios, incluyendo **superseries** (varios ejercicios encadenados sin descanso entre medias).
2. **Ejecutar un entreno** a partir de una rutina, registrando por cada serie: **peso, repeticiones y tiempo de descanso**. Los ejercicios pueden ser **por repeticiones** o **por tiempo** (planchas, cardio, isométricos).
3. Usar un **cronómetro de descanso** entre series, con avisos (sonido + vibración) y presets (60/90/120/180 s).
4. Ver el **historial** de entrenos, el **progreso** por ejercicio y sus **récords personales (PRs)**.
5. Alternar entre **modo claro y oscuro**.

## Stack técnico (úsalo tal cual)

- **Vite + React + TypeScript**
- **pnpm** como gestor de paquetes (usa `pnpm`, no `npm` ni `yarn`, en todos los comandos)
- **React Router** para navegación
- **Dexie.js** (IndexedDB) para persistencia local
- **Tailwind CSS** para estilos (mobile-first)
- **vite-plugin-pwa** (Workbox) para service worker, manifest e instalación
- Sin librerías de estado externas: usa Context + hooks. Si algo crece, propón Zustand antes de añadirlo.

## Principios de diseño

- **Mobile-first**: se usa con una mano, en el gimnasio, con pulgar. Botones grandes, contraste alto.
- **Offline real**: la app funciona sin conexión desde el primer arranque; los datos nunca salen del dispositivo.
- **El cronómetro debe sobrevivir** al cambio de pestaña/bloqueo de pantalla: calcula el tiempo con `Date.now()` (timestamps), no con contadores de `setInterval` acumulados.
- Nada de perder datos: guarda en IndexedDB de forma incremental mientras se entrena.

---

## Dirección visual (estética de gimnasio, moderna)

La app tiene que sentirse **atlética, enérgica y de gimnasio**, no como un formulario de datos. Antes de escribir CSS, elige un sistema de tokens intencionado (color, tipografía, layout) y evita los defaults genéricos: en apps fitness el cliché es "fondo casi negro + un único verde ácido"; parte de una idea propia en vez de esa.

**El protagonista son los números.** En una app de gym, lo característico es el dato en grande: el peso, las reps y el cronómetro deben leerse a distancia de brazo, con una mano y sudando. Haz que la tipografía numérica sea el elemento memorable: una fuente de display con carácter (geométrica o ligeramente condensada, con aire deportivo) para cifras y titulares, cifras **tabulares** de peso grande, y una fuente de cuerpo limpia y legible para el resto. No uses las mismas familias por defecto de cualquier proyecto.

**Paleta (punto de partida, ajústala con criterio):**
- Base oscura pero no negro puro: un grafito/carbón profundo (p. ej. `#12141A`) con una superficie ligeramente más clara para las tarjetas.
- Texto principal casi blanco de alto contraste y un gris para texto secundario.
- **Un acento enérgico** que dé la sensación de esfuerzo/potencia (elígelo tú con intención: un tono vibrante y saturado). Úsalo con restricción: acciones primarias, serie activa, cuenta atrás y momento de PR.
- Define la misma paleta también en **modo claro** (fondo hueso, superficies blancas, mismo acento).

**Layout y detalle:** tarjetas con esquinas redondeadas y profundidad sutil, espaciado generoso, jerarquía clara. La serie en curso debe destacarse del resto. El cronómetro de descanso es un momento de pantalla propio: cuenta atrás enorme y central.

**Movimiento con moderación:** una sola pieza orquestada memorable — la celebración de **nuevo PR** (breve, con vibración). Micro-interacciones al completar una serie y en la cuenta atrás. Nada más; el exceso de animación delata que es generado. Respeta `prefers-reduced-motion`.

**Suelo de calidad:** responsive hasta móvil, foco de teclado visible, contraste AA, áreas táctiles grandes.

---

## Modelo de datos (TypeScript)

```ts
// Grupos musculares soportados
type MuscleGroup =
  | 'pecho' | 'espalda' | 'pierna' | 'hombro'
  | 'biceps' | 'triceps' | 'core' | 'gluteo' | 'cardio' | 'otro';

// Un ejercicio se mide por repeticiones o por tiempo
type ExerciseKind = 'reps' | 'time';

// Un ejercicio del catálogo (predefinido o creado por el usuario)
interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  kind: ExerciseKind;       // 'reps' (peso × reps) o 'time' (segundos, ej. plancha, cardio)
  notes?: string;
  isCustom: boolean;
}

// Configuración de un ejercicio dentro de una rutina (los "objetivos")
interface RoutineExercise {
  exerciseId: string;
  order: number;
  targetSets: number;
  targetReps?: number;          // objetivo orientativo (solo kind === 'reps')
  targetDurationSeconds?: number; // objetivo (solo kind === 'time')
  targetWeight?: number;        // kg (opcional también en ejercicios por tiempo lastrados)
  restSeconds: number;          // descanso por defecto para ese ejercicio
  supersetGroup?: string;       // ejercicios con el mismo valor forman una superserie
}

// Una plantilla de rutina reutilizable
interface Routine {
  id: string;
  name: string;
  description?: string;
  exercises: RoutineExercise[];
  createdAt: number;
  updatedAt: number;
}

// Una serie registrada durante un entreno
interface SetLog {
  setNumber: number;
  weight?: number;          // kg (ejercicios con peso)
  reps?: number;            // solo kind === 'reps'
  durationSeconds?: number; // solo kind === 'time'
  restSeconds?: number;     // descanso real que se tomó
  rpe?: number;             // opcional (esfuerzo percibido 1-10)
  completed: boolean;
}

// Récord personal por ejercicio (se puede calcular desde las sesiones y cachear)
interface PersonalRecord {
  exerciseId: string;
  bestWeight?: number;        // mayor peso levantado
  bestReps?: number;          // más reps en una serie
  bestEst1RM?: number;        // 1RM estimada (fórmula de Epley) para kind 'reps'
  bestDurationSeconds?: number; // mayor tiempo para kind 'time'
  bestVolume?: number;        // mayor volumen (peso × reps) en una serie
  achievedAt: number;         // cuándo se logró
}

// Preferencias de la app
interface Settings {
  theme: 'light' | 'dark' | 'system';
  weightUnit: 'kg' | 'lb';
}

interface SessionExercise {
  exerciseId: string;
  order: number;
  sets: SetLog[];
}

// Un entreno concreto (una sesión ejecutada)
interface WorkoutSession {
  id: string;
  routineId?: string;       // de qué rutina salió (opcional si es libre)
  routineName: string;      // copia por si se borra la rutina
  date: number;             // timestamp del inicio
  startTime: number;
  endTime?: number;
  exercises: SessionExercise[];
  notes?: string;
}
```

Usa Dexie con estas tablas: `exercises`, `routines`, `sessions`, `records` (PRs cacheados) y `settings`. Indexa por lo que se consulta (p. ej. `sessions.date`, `exercises.muscleGroup`, `records.exerciseId`).

---

## Estructura de carpetas propuesta

```
src/
  db/            # Dexie: definición de tablas + helpers CRUD
  types/         # interfaces TS del modelo de datos
  context/       # ActiveWorkoutContext, ThemeContext
  hooks/         # useRestTimer, useWakeLock, useSessions, useTheme, usePRs...
  components/    # UI reutilizable (Button, Timer, SetRow, SupersetGroup, Sheet...)
  pages/         # Home, Routines, RoutineEditor, Workout, History, ExerciseDetail, Records, Settings
  lib/           # cálculos: 1RM estimada, detección de PRs, volumen
  seed/          # catálogo inicial de ejercicios (con kind reps/time)
  App.tsx
  main.tsx
```

---

## Fases de desarrollo

Constrúyelo en este orden. **Al terminar cada fase, para y muéstrame el resultado** antes de seguir.

### Fase 0 — Setup + tema claro/oscuro
- Proyecto Vite + React + TS creado con **pnpm** (`pnpm create vite`). Usa `pnpm` para instalar y ejecutar todo (`pnpm add`, `pnpm dev`, `pnpm build`). Instala dependencias (Dexie, React Router, Tailwind, vite-plugin-pwa).
- Configura Tailwind con `darkMode: 'class'` y define paletas para claro y oscuro con variables CSS, siguiendo la **Dirección visual** de arriba (base grafito, acento enérgico, tipografía numérica de display). Importa las fuentes elegidas.
- Crea `ThemeContext` + `useTheme`: alterna claro/oscuro/sistema, respeta `prefers-color-scheme` y persiste la elección en `settings` (Dexie). Aplica la clase `dark` en la raíz del documento.
- Configura `vite-plugin-pwa` con `manifest` (nombre, `display: standalone`, `theme_color`, iconos placeholder 192/512).
- Rutas base y un layout mobile-first con navegación inferior (Home / Rutinas / Historial / PRs), y un botón de tema accesible.

### Fase 1 — Datos + catálogo de ejercicios
- Define el esquema Dexie y los tipos (incluido `kind: 'reps' | 'time'`).
- Crea un `seed` con ~30 ejercicios comunes por grupo muscular, marcando los que son **por tiempo** (plancha, mountain climbers, cardio, isométricos…).
- Pantalla de librería de ejercicios: listar, buscar, filtrar por grupo, ver el tipo (reps/tiempo), y **crear ejercicio personalizado** eligiendo su `kind`.

### Fase 2 — Rutinas (con superseries)
- Listar rutinas, crear/editar/duplicar/borrar.
- Editor de rutina: añadir ejercicios del catálogo, reordenar, y por cada uno fijar objetivos según su tipo: series + (reps o duración) + peso opcional + descanso.
- **Superseries**: permitir agrupar dos o más ejercicios en una superserie (`supersetGroup`). Visualmente deben verse encadenados; el descanso se aplica al final del grupo, no entre ejercicios de la misma superserie.

### Fase 3 — Ejecutar entreno
- Desde una rutina, iniciar una sesión (`ActiveWorkoutContext`).
- Registrar series según el tipo de ejercicio:
  - **Por reps**: campos peso + reps.
  - **Por tiempo**: campo duración (con un cronómetro ascendente opcional para cronometrar en vivo la serie).
- Superseries: la UI alterna entre los ejercicios del grupo serie a serie, y solo lanza el descanso al completar la ronda.
- Autorrelleno inteligente: la nueva serie hereda peso/reps/duración de la anterior.
- Guardado incremental en IndexedDB. Botón "Finalizar entreno" que cierra la sesión.

### Fase 4 — Cronómetro de descanso
- Hook `useRestTimer` basado en timestamps (sobrevive a background).
- Se inicia automáticamente al completar una serie (o una ronda de superserie) con el `restSeconds` correspondiente; presets 60/90/120/180 y ± 15 s.
- Al terminar: sonido + `navigator.vibrate`. Muestra cuenta atrás grande y visible.
- Registrar el descanso real en el `SetLog`.

### Fase 5 — Historial y progreso
- Lista de entrenos pasados con fecha, rutina, volumen total y duración.
- Detalle de sesión.
- Vista por ejercicio: evolución del peso máximo / volumen (reps) o mejor tiempo (time) a lo largo del tiempo, con un gráfico simple.

### Fase 6 — Récords personales (PRs)
- En `lib/`, funciones para calcular por ejercicio: mejor peso, más reps, mejor volumen en una serie, **1RM estimada** (fórmula de Epley: `1RM = peso × (1 + reps/30)`) para `kind: 'reps'`, y mejor tiempo para `kind: 'time'`.
- Recalcular/cachear los PRs en la tabla `records` al finalizar cada entreno.
- **Detección en vivo**: al registrar una serie que supera un récord, mostrar un aviso celebratorio ("¡Nuevo PR!") con vibración.
- Página **PRs**: lista de récords por ejercicio, ordenable, con la fecha en que se logró.

### Fase 7 — Pulido PWA
- Iconos reales, splash, `theme-color` (coherente con claro/oscuro).
- Verifica instalación en móvil y funcionamiento offline.
- `useWakeLock` para mantener la pantalla encendida durante el entreno.
- `navigator.storage.persist()` para proteger los datos de borrados automáticos.
- Exportar/importar datos en JSON (backup manual).

---

## Criterios de aceptación

- [ ] Se instala como app en el móvil y arranca sin conexión.
- [ ] Puedo crear una rutina, ejecutarla y registrar peso/reps/descanso por serie.
- [ ] Puedo crear ejercicios **por tiempo** y registrar su duración.
- [ ] Puedo agrupar ejercicios en **superserie** y la app respeta el descanso solo al final del grupo.
- [ ] La app detecta y muestra mis **récords personales**, incluida la 1RM estimada.
- [ ] Puedo alternar **modo claro/oscuro** y se recuerda mi elección.
- [ ] El cronómetro sigue contando bien aunque bloquee la pantalla o cambie de app.
- [ ] Al reabrir la app, mis rutinas, historial y PRs siguen ahí.
- [ ] La UI se usa cómodamente con una mano en pantalla de móvil.

Empieza por la **Fase 0**. Cuando la termines, enséñame los comandos y ficheros clave y espera mi OK.
