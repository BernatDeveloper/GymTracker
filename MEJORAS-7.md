# Mejoras 7 — GymTracker PWA (Fase 32)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md`, `MEJORAS-3.md`, `MEJORAS-4.md`, `MEJORAS-5.md` y `MEJORAS-6.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local.

---

## Fase 32 — Sustituir los scrolls horizontales de chips por un modal de lista

### El problema
Varias pantallas usan filtros como **chips en una fila con scroll horizontal** (grupos musculares, tipos, filtros de rutina…). En móvil esto es incómodo: no se ven las opciones ocultas, hay que arrastrar a ciegas y aparece una barra de scroll horizontal poco estética.

Se ve, entre otros sitios, en:
- **Ejercicios** (filtro Todos / Pecho / Espalda / … con scroll).
- **Añadir ejercicio** dentro del editor de rutinas (mismo filtro con scroll).
- **Historial** (filtro Todas / por rutina, con scroll).

### La solución
Sustituir **todos** los filtros de tipo "chips con scroll horizontal" de la app por un **botón que abre un modal con las opciones en lista vertical**.

- **Aplícalo en toda la app**, no solo en las tres pantallas de ejemplo: busca cualquier fila de chips con overflow horizontal y cámbiala por este patrón.
- **Botón disparador**: que muestre el filtro activo y deje claro que es pulsable (con un icono adecuado, p. ej. lista/embudo/chevron). Elige la forma exacta que **mejor encaje con la estética** de la app (atlética, moderna); mantén coherencia entre todos los filtros.
- **Modal**: reutiliza el **mismo componente de bottom sheet** ya existente (el de la Fase 23, con cierre por X, arrastrar hacia abajo y tocar fuera). No crees un componente de modal nuevo.
- **Contenido del modal**: todas las opciones en **vertical**, la **activa marcada** (check o resaltado). 
- **Selección única**: al elegir una opción, se aplica el filtro y **se cierra** el modal. (Los filtros actuales son de una sola opción.)
- Si la lista es larga, scroll **vertical** dentro del modal (nunca horizontal).

### Detalles
- Que no quede **ningún scroll horizontal** de chips en la app tras el cambio.
- Accesibilidad: el botón con `aria-label` claro, y las opciones navegables/foco correcto dentro del modal.
- Respeta `safe-area` y `prefers-reduced-motion`.
- Comprueba que el filtro sigue funcionando igual que antes (mismos resultados), solo cambia la forma de elegirlo.

### Criterios de aceptación
- [ ] No queda ningún filtro de chips con scroll horizontal en la app.
- [ ] En Ejercicios, Añadir ejercicio e Historial (y cualquier otro sitio con ese patrón) el filtro se elige desde un modal de lista vertical.
- [ ] El botón disparador muestra el filtro activo y encaja con la estética.
- [ ] El modal reutiliza la bottom sheet existente y se cierra por X, arrastre y toque fuera.
- [ ] Al elegir una opción se aplica y se cierra; la activa aparece marcada.
- [ ] Los resultados del filtrado son los mismos que antes.

Cuando termines, enséñame el resultado y espera mi OK.
