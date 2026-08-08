# GymTracker

PWA instalable y offline-first para el gimnasio: crear rutinas, ejecutar entrenos registrando peso/reps/tiempo/descanso, cronómetro de descansos, récords personales. Todos los datos viven en el dispositivo; no hay backend.

El roadmap completo por fases y el modelo de datos están en `PROMPT.md`. El resumen del proyecto, en `README.md`.

## Stack

- Vite + React + TypeScript
- **pnpm** como gestor de paquetes (nunca npm ni yarn)
- React Router para navegación
- Dexie.js (IndexedDB) para persistencia local
- Tailwind CSS (`darkMode: 'class'`), mobile-first
- vite-plugin-pwa (Workbox) para service worker, manifest e instalación
- Estado con React Context + hooks (Zustand solo si algo lo justifica)

## Comandos

- Instalar dependencias: `pnpm install`
- Añadir paquete: `pnpm add <paquete>` (dev: `pnpm add -D <paquete>`)
- Arrancar en desarrollo: `pnpm dev`
- Build de producción: `pnpm build`
- Previsualizar el build: `pnpm preview`

## Convenciones

- TypeScript en todo el proyecto; tipos del modelo de datos en `src/types/`.
- Estructura: `db/`, `types/`, `context/`, `hooks/`, `components/`, `pages/`, `lib/`, `seed/`.
- Diseño mobile-first: se usa con una mano en el gimnasio; botones grandes y buen contraste.
- Soportar tema claro y oscuro en cualquier UI nueva.
- Estética atlética de gimnasio: base oscura grafito (no negro puro), acento enérgico usado con restricción, y tipografía numérica de display como protagonista (peso/reps/crono en grande, cifras tabulares). Evita el default "negro + verde ácido". La dirección visual completa está en `PROMPT.md`.

## Requisitos no obvios

- El cronómetro de descanso se calcula con timestamps (`Date.now()`), no acumulando `setInterval`, para que siga siendo correcto tras bloquear la pantalla o cambiar de app.
- Los ejercicios son de dos tipos (`kind`): por repeticiones (peso × reps) o por tiempo (duración en segundos).
- En una superserie, el descanso se aplica solo al terminar la ronda del grupo, no entre los ejercicios que la componen.
- Los datos no salen del dispositivo; el único backup es exportar/importar JSON.
- Guardado incremental en IndexedDB durante el entreno para no perder series a medias.
