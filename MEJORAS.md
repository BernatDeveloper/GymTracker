# Mejoras — GymTracker PWA (Fases 8–13)

> Continuación de `PROMPT.md`. La app base (Fases 0–7) ya está construida.
> Aplica estas fases **en orden** y **para al terminar cada una** para que la revise antes de seguir.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos solo en local.

---

## Orden y por qué

1. **Fase 8 — Cimientos técnicos** primero: sin migraciones de esquema, cualquier mejora que añada campos rompe a quien ya tiene datos.
2. **Fase 9 — Catálogo y entrada de datos**: el teclado numérico lo reutilizan las fases siguientes.
3. **Fase 10 — Control del entreno en vivo**.
4. **Fase 11 — Asistencia inteligente** (necesita historial + ajustes).
5. **Fase 12 — Cierre de sesión y motivación**.
6. **Fase 13 — Notificaciones** al final (permisos + limitaciones de plataforma).

Varias mejoras añaden campos al modelo o interruptores en la pantalla de Ajustes. **Cada cambio de esquema debe pasar por una migración de Dexie** (Fase 8) y **cada opción configurable debe tener su toggle en Ajustes** y su campo en `Settings`.

---

## Fase 8 — Cimientos técnicos y robustez PWA

Haz **8.1 lo primero de todo**; el resto son independientes entre sí.

### 8.1 Migraciones de esquema en Dexie con versionado
- Estructura la base de datos con `db.version(n).stores({...}).upgrade(tx => ...)`.
- Regla de oro: **nunca modifiques una versión ya publicada**; para cambiar el esquema, añade una versión nueva con su `upgrade` que transforme los datos existentes.
- Centraliza el número de versión y documenta en un comentario qué cambió en cada una.
- Escribe la migración pensando en un usuario que ya tiene rutinas, sesiones y PRs guardados: no debe perder nada.
- A partir de aquí, **cualquier fase que añada o cambie campos crea una nueva versión de Dexie**.

### 8.2 Safe-area insets
- Aplica `env(safe-area-inset-*)` (top/bottom/left/right) para que la navegación inferior, cabeceras y botones flotantes no queden tapados por el notch, la barra de gestos del iPhone ni bordes redondeados.
- Añade `viewport-fit=cover` al meta viewport.
- Verifica en iPhone con notch y en Android con barra de gestos.

### 8.3 Prompt de actualización del service worker
- Con `vite-plugin-pwa`, detecta cuando hay una versión nueva del SW (`onNeedRefresh`).
- Muestra un aviso discreto y no intrusivo tipo "Hay una nueva versión — Actualizar", que al pulsarlo recargue con la versión nueva.
- Maneja también `onOfflineReady` para confirmar que la app quedó lista sin conexión.

### 8.4 Evitar salir sin querer a mitad de entreno
- Si hay un entreno activo, intercepta la navegación interna (React Router) y el cierre/recarga (`beforeunload`) con una confirmación: "Tienes un entreno en curso, ¿seguro que quieres salir?".
- No molestes cuando no hay sesión activa.
- Asegúrate de que, aun saliendo, el guardado incremental haya persistido lo registrado hasta ese momento.

---

## Fase 9 — Catálogo de ejercicios y entrada de datos

### 9.1 Eliminar y modificar ejercicios
- Permite editar cualquier ejercicio (nombre, grupo muscular, `kind`, notas) y eliminarlo.
- **Integridad referencial** (importante): las sesiones del historial referencian el ejercicio por `exerciseId`. Para no corromper el historial:
  - Usa **borrado lógico** (`isArchived`): el ejercicio deja de aparecer al crear rutinas, pero el historial pasado se sigue mostrando bien.
  - Si el ejercicio está usado en alguna **rutina**, avisa antes de archivar y ofrece quitarlo de esas rutinas.
  - Distingue ejercicios del catálogo base (seed) de los personalizados; editar uno del seed puede marcarlo como personalizado o guardar la variante.
- Este cambio toca el esquema → nueva versión de Dexie (Fase 8.1).

### 9.2 Teclado numérico propio
- Crea un componente de entrada numérica **propio** (no el teclado nativo del móvil): botones grandes, pensados para el pulgar con la mano sudada.
- Controles rápidos: botones `+`/`−` con incrementos adecuados (peso: pasos de 1.25 / 2.5 / 5 y decimales; reps: enteros de 1 en 1), y opción de teclear el valor.
- Evita que el input dispare el teclado del sistema (usa `inputMode` adecuado o un input no editable que abra tu teclado).
- Reutilízalo en todos los registros de peso/reps/duración y en las fases siguientes.

---

## Fase 10 — Control del entreno en vivo

Permite modificar la sesión en curso sin salir de ella (la máquina está ocupada, quieres cambiar el orden, etc.). Todo actúa sobre `ActiveWorkoutContext`:

- **Reordenar** ejercicios de la sesión (arrastrar o subir/bajar).
- **Saltar** un ejercicio: se marca como omitido, no cuenta como incompleto ni rompe el resumen final.
- **Sustituir** un ejercicio por otro del catálogo, conservando el hueco en la sesión (decide si arrastra las series ya hechas o empieza limpio para el nuevo).
- **Añadir** un ejercicio no previsto a mitad de sesión.
- Persistencia incremental de todos estos cambios.

---

## Fase 11 — Asistencia inteligente (configurable)

Ambas funciones se pueden **activar/desactivar desde Ajustes**. Añade los campos correspondientes a `Settings` (con su migración) y sus toggles en la pantalla de Ajustes.

### 11.1 Rampa de calentamiento (desactivable)
- Dado el peso de trabajo de un ejercicio, sugiere series de aproximación por porcentajes (p. ej. ~40% / 60% / 80% antes de las series efectivas).
- Marca esas series como **calentamiento**: no cuentan para el volumen ni para los PRs.
- Ajuste global en Settings (on/off) y, si es sencillo, número de series de rampa configurable.
- Muéstralo de forma no intrusiva al empezar el ejercicio; el usuario puede ignorarlo.

### 11.2 Sugerencia de progresión (desactivable)
- En `lib/`, una función que analice las últimas N sesiones de cada ejercicio y detecte cuándo procede progresar (regla clara y ajustable, p. ej.: "si has completado todas las series al objetivo de reps durante 2 sesiones seguidas → sugiere subir el peso un incremento").
- Muestra la sugerencia como un aviso discreto al iniciar ese ejercicio ("La última vez lo bordaste: prueba +2.5 kg"). Nunca cambia el peso automáticamente; solo propone.
- Incremento sugerido configurable; toggle global en Settings.
- Se apoya en el historial y los PRs ya existentes (Fases 5–6).

---

## Fase 12 — Cierre de sesión y motivación

### 12.1 Pantalla de resumen al terminar
- Al finalizar un entreno, muestra un resumen que **cierre el bucle**:
  - Volumen total (Σ peso × reps) y desglose por grupo muscular.
  - Duración de la sesión y tiempo de descanso medio.
  - **PRs conseguidos hoy**, destacados.
  - **Comparativa "vs. la vez anterior"** de la misma rutina (volumen, duración, si has subido pesos).
- Tono motivador y visual (es el momento de recompensa). Opción de compartir/guardar.

### 12.2 Objetivo semanal, rachas y logros
- **Objetivo semanal** configurable en Ajustes (p. ej. "3 entrenos/semana"), con progreso visible en la Home.
- **Racha**: días/semanas consecutivas cumpliendo el objetivo, calculada desde las fechas de las sesiones.
- **Logros**: insignias derivadas de los datos (primer entreno, X entrenos totales, primer PR, hitos de racha, hito de volumen…). Guárdalos/cachéalos (nueva versión de Dexie) o derívalos al vuelo si es barato.
- Widgets en la Home que muestren objetivo de la semana, racha actual y último logro.

---

## Fase 13 — Notificaciones

Al final por dos motivos: requieren gestión de permisos y tienen **limitaciones de plataforma** que hay que manejar con honestidad.

- **Pide permiso en el momento adecuado** (tras una acción del usuario, no al cargar la app), y degrada con elegancia si lo deniega.
- **Aviso del cronómetro en segundo plano**: programa una notificación local al terminar el descanso para que avise aunque la pantalla esté apagada y el móvil en el bolsillo. Complementa (no sustituye) el cálculo por timestamps ya existente.
- **Recordatorio de entreno**: notificación en los días/horas que el usuario configure.
- **Empujón si se rompe una racha**: si el usuario está a punto de perder la racha (Fase 12.2), un aviso amable.

**Limitaciones que debes contemplar y comunicar en la UI:**
- En **iOS/Safari (PWA)** las notificaciones son limitadas y solo funcionan con la app instalada en pantalla de inicio; `navigator.vibrate` **no funciona** en iPhone, y el audio del crono **no suena hasta la primera interacción** del usuario (desbloquea el `AudioContext` en el primer toque).
- La programación de notificaciones locales a futuro sin backend es limitada en web; usa lo disponible (notificaciones al vencer un temporizador activo, y `Periodic Background Sync` donde exista) y sé claro con el usuario sobre qué avisos son fiables en su dispositivo.

---

## Criterios de aceptación

- [ ] Cambiar el modelo de datos no borra los datos de quien ya usaba la app (migraciones OK).
- [ ] La UI respeta el notch y la barra de gestos; nada queda tapado.
- [ ] Al publicar una versión nueva, la app ofrece actualizar en vez de quedarse cacheada.
- [ ] No puedo salir sin querer de un entreno en curso.
- [ ] Puedo editar y archivar ejercicios sin romper el historial.
- [ ] Registro peso/reps con un teclado propio cómodo, sin el teclado del sistema.
- [ ] Puedo reordenar, saltar, sustituir y añadir ejercicios a mitad de sesión.
- [ ] La rampa de calentamiento y la sugerencia de progresión funcionan y se pueden desactivar en Ajustes.
- [ ] Al terminar veo un resumen con volumen, PRs de hoy, duración y comparativa con la vez anterior.
- [ ] Tengo objetivo semanal, racha y logros visibles en la Home.
- [ ] Recibo avisos de crono/recordatorio/racha, con degradación elegante donde la plataforma no lo permita.

Empieza por la **Fase 8.1 (migraciones)**. Cuando termines la Fase 8, enséñamela y espera mi OK.
