# Mejoras 2 — GymTracker PWA (Fases 16–21)

> Continuación de `PROMPT.md`, `MEJORAS.md` y `PERSISTENCIA.md`. La app (Fases 0–15) ya está construida y desplegada.
> Aplica estas fases **en orden** y **para al terminar cada una** para que la revise antes de seguir.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, migraciones de Dexie para cualquier cambio de esquema.

---

## Orden y por qué

1. **Fase 16 — Bugs y ajustes rápidos**: correcciones cortas e independientes, para dejar la base limpia.
2. **Fase 17 — Diálogos de confirmación custom**: pieza reutilizable que necesitan las fases 18 y 21. Va antes.
3. **Fase 18 — Borrado y restablecimiento de datos**: usa los diálogos de la Fase 17.
4. **Fase 19 — Cronómetro en ejercicios de tiempo**.
5. **Fase 20 — Responsive**.
6. **Fase 21 — Animaciones y micro-interacciones**: pulido final, apóyate en la confirmación de la Fase 17.

---

## Fase 16 — Bugs y ajustes rápidos

Cambios cortos e independientes entre sí.

### 16.1 Teclado numérico propio también al crear/editar rutinas
- **Bug**: al fijar pesos, tiempos o reps en el editor de rutinas aparece el teclado numérico **nativo** del móvil en vez del teclado propio (el de la Fase 9.2).
- Enruta todos los inputs numéricos del editor de rutinas por el **mismo componente de teclado propio** que ya se usa durante el entreno. Ningún input numérico de la app debe abrir el teclado del sistema.

### 16.2 Cerrar la lista de ejercicios de la rutina en curso
- **Bug**: durante un entreno, al abrir la lista de ejercicios (para ver lo que queda o reordenar), si hay muchos ejercicios ocupa toda la pantalla y **no se puede cerrar**; hay que salir y reabrir la app.
- Arréglalo: el panel/hoja debe tener una **altura máxima** con **scroll interno** y un **botón de cerrar (X)** siempre visible (cabecera fija). Debe poder cerrarse también tocando fuera o con gesto de deslizar hacia abajo si es una bottom sheet.

### 16.3 El logo del header lleva a Home
- Al pulsar el logo "GYM TRACKER" de la barra superior, navega a la Home. Dale estilo de elemento pulsable (cursor/hover) y `aria-label`.

### 16.4 Rampa de calentamiento y sugerencia de progresión desactivadas por defecto
- Cambia el valor **por defecto** de ambas opciones (Fase 11) a **desactivado** para instalaciones nuevas.
- No fuerces el cambio a quien ya tenga una preferencia guardada; solo afecta al valor por defecto. (El usuario puede activarlas cuando quiera en Ajustes.)

---

## Fase 17 — Diálogos de confirmación custom (corporativos)

Base reutilizable para toda la app. Hazla antes de las fases 18 y 21.

- Sustituye **todos** los `alert()` y `confirm()` nativos por un sistema de diálogos propio, con la **estética de la app** (colores, tipografía, esquinas, modo claro/oscuro).
- Implementación recomendada: un componente `<ConfirmDialog>` reutilizable + un hook `useConfirm()` que devuelva una promesa (`const ok = await confirm({ title, message, confirmText, tone })`). Es la vía más limpia, sin dependencias pesadas y totalmente temable.
  - Alternativa si prefieres librería: `sweetalert2` (+ tema propio), pero requiere trabajo extra para que quede corporativo; el componente propio suele ser más escalable aquí.
- Soporta variantes de **tono**: normal y **destructivo** (rojo/acento de peligro) para acciones de borrado.
- Accesible: foco atrapado dentro del diálogo, cierre con Escape, `role="dialog"`, foco inicial en el botón seguro.
- A partir de aquí, cualquier acción irreversible (borrar rutina, ejercicio, registro, restablecer) usa este sistema.

---

## Fase 18 — Borrado y restablecimiento de datos

Todas las acciones destructivas usan los diálogos de la Fase 17. Para que los cambios se reflejen **en toda la app al instante** (incluidas las cards de la Home), usa consultas reactivas de Dexie (`useLiveQuery` de `dexie-react-hooks`) donde muestres estos datos.

### 18.1 Eliminar registros del Historial
- Permite eliminar una sesión concreta del historial, con confirmación destructiva.
- Al borrar una sesión, **recalcula los PRs**: si esa sesión contenía un récord, el PR debe recomputarse a partir del resto del historial (puede bajar o desaparecer). No dejes PRs "huérfanos" apuntando a una sesión borrada.

### 18.2 Eliminar récords (PRs)
- Permite eliminar entradas en la pantalla de PRs, con confirmación.
- Deja claro el comportamiento: si el PR se recalcula desde el historial, "eliminarlo" debe tener sentido (p. ej. recomputar desde las sesiones existentes); documenta la decisión en el código.

### 18.3 Sincronización con las cards de la Home
- Las cards de la Home (PRs y entrenos) deben **actualizarse automáticamente** cuando se borra algo en Historial o en PRs. Con `useLiveQuery` esto sale gratis; verifica que no queden vistas con datos cacheados a mano.

### 18.4 Restablecer todo (reset de fábrica) en Ajustes
- Opción en Ajustes para **borrar todos los datos y volver al estado inicial** (rutinas, sesiones, PRs, ajustes).
- **Doble confirmación** con diálogo destructivo, y un recordatorio explícito de **exportar copia antes** (enlaza a la exportación de la Fase 14). Idealmente, texto que obligue a leer ("Se borrará todo y no se puede deshacer").
- Al restablecer: vacía todas las tablas de Dexie, restaura `Settings` a sus valores por defecto y **vuelve a sembrar el catálogo base de ejercicios** (el `seed`), para que la app no quede vacía ni rota.
- Hazlo dentro de una transacción de Dexie (atómico) y lleva al usuario a la Home al terminar.

---

## Fase 19 — Cronómetro en ejercicios de tiempo

- En los ejercicios por tiempo (`kind: 'time'`), muestra un **cronómetro ascendente** al ejecutar la serie.
- Al alcanzar la **duración objetivo** del ejercicio, emite **pitido + vibración** (reutiliza exactamente el mismo mecanismo de aviso que el fin del descanso), pero **el cronómetro NO se detiene**: sigue corriendo hasta que el usuario pulse "Completar serie".
- Registra la **duración real** transcurrida en el `SetLog` (no la objetivo).
- Respeta las limitaciones de plataforma ya conocidas (en iOS no hay vibración y el audio requiere una interacción previa para desbloquear el `AudioContext`); degrada con elegancia.

---

## Fase 20 — Responsive

La app se rompe en varios puntos en pantallas estrechas. Revisión mobile-first y corrección.

### 20.1 Puntos concretos detectados
- **Card de rutina** (Editar / Duplicar / Borrar): en móvil el botón "Borrar" queda **cortado** fuera de la card. Haz que los tres botones quepan siempre (ajusta a ancho completo, que hagan wrap, o iconos + texto adaptativo). Sin overflow horizontal.
- **Historial**: los campos "Desde / Hasta" y los filtros deben adaptarse sin desbordar ni quedar apretados en pantallas pequeñas.
- Revisa el resto de pantallas buscando overflow horizontal, texto cortado y botones que se salen.

### 20.2 Selector de tema compacto
- El control de tema (Sistema / Claro / Oscuro) debe mostrar **solo el icono** por debajo de ~500px de ancho, ocultando el texto. En pantallas más anchas, icono + texto. Mantén `aria-label` para accesibilidad cuando solo se vea el icono.

### 20.3 General
- Comprueba que no haya scroll horizontal en ningún ancho de móvil habitual (320–430px).
- Áreas táctiles suficientes y sin solapes.

---

## Fase 21 — Animaciones y micro-interacciones

Pulido visual, con **moderación** y respetando `prefers-reduced-motion`. La estética debe seguir siendo atlética, no recargada.

- Librería recomendada: **Framer Motion** (`framer-motion`) para entradas/salidas y micro-interacciones. Para las listas ordenables por arrastre, usa su componente `Reorder`, o `@dnd-kit` si necesitas un arrastre táctil más robusto.

### 21.1 Reordenar ejercicios con animación
- En el **editor de rutinas** y en la **reordenación durante el entreno**, el arrastre debe ser fluido: los elementos se desplazan con transición suave al cambiar de posición.

### 21.2 Confirmación + animación al eliminar
- Toda eliminación (rutina, ejercicio, registro de historial o PR) pide **confirmación** (diálogo de la Fase 17) y, al confirmarse, el elemento desaparece con una **animación breve** (fade/slide-out) en vez de esfumarse de golpe.

### 21.3 Otras micro-interacciones (donde aporten)
- Aparición escalonada de cards al entrar en una pantalla, transición al completar una serie, feedback al pulsar botones principales, y una animación algo más marcada en el momento de **nuevo PR** (ya previsto en la Fase 6).
- Nada de exceso: una animación por acción, cortas, que ayuden a entender qué pasó. Respeta siempre `prefers-reduced-motion`.

---

## Criterios de aceptación

- [ ] Ningún input numérico abre el teclado del sistema; siempre el propio.
- [ ] La lista de ejercicios durante el entreno se puede cerrar siempre (X / fuera / gesto) y hace scroll.
- [ ] El logo del header lleva a Home.
- [ ] Rampa y progresión vienen desactivadas por defecto en instalaciones nuevas.
- [ ] No queda ningún `alert`/`confirm` nativo: todos son diálogos custom y corporativos.
- [ ] Puedo eliminar sesiones del historial y PRs; las cards de la Home se actualizan solas y los PRs se recalculan.
- [ ] "Restablecer todo" borra y re-siembra correctamente, con doble confirmación y aviso de backup.
- [ ] En ejercicios de tiempo suena/vibra al llegar al objetivo y el crono sigue hasta completar la serie, guardando el tiempo real.
- [ ] No hay overflow horizontal ni botones cortados en móvil; el selector de tema muestra solo icono en pantallas estrechas.
- [ ] Reordenar y eliminar tienen animaciones suaves; se respeta `prefers-reduced-motion`.

Empieza por la **Fase 16**. Cuando la termines, enséñamela y espera mi OK.
