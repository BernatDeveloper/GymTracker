# Mejoras 4 — GymTracker PWA (Fase 23)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md` y `MEJORAS-3.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local.

---

## Fase 23 — Arreglo del cierre de los paneles (bottom sheets)

Los paneles que aparecen deslizándose desde abajo (teclado numérico de peso/reps/series, reordenar ejercicios, crear ejercicio…) tienen problemas de cierre, distintos según la plataforma.

### Problemas detectados

**Android**
- El botón **X sí cierra** el panel.
- **No funciona** el gesto de **arrastrar el panel hacia abajo** para cerrarlo.

**Apple (iOS/Safari)** — localizado en el **teclado numérico** (peso/reps/series):
- El botón **X no cierra** el panel.
- Al pulsar un valor / "Aceptar", **el panel no se cierra** (aunque el valor **sí se guarda** correctamente). Hay que deslizar o tocar fuera para cerrarlo.

### Paso 0 — Revisar la arquitectura de los paneles (hazlo primero)
- Comprueba si el teclado numérico, el panel de reordenar y el de crear ejercicio usan **el mismo componente base** de bottom sheet o cada uno va por su lado.
- **Unifícalos en un único componente de bottom sheet reutilizable** si no lo están ya. Todo el comportamiento de cierre (X, arrastrar hacia abajo, tocar fuera, Escape) debe vivir en ese componente y funcionar igual en todos los paneles y en ambas plataformas.
- Recomendación: si el arrastre a mano da problemas de compatibilidad, usa una librería de bottom sheet probada en móvil (p. ej. `vaul`) en lugar de gestionar el gesto manualmente; es más robusta en iOS y Android. Evalúalo y elige lo más fiable.

### Comportamiento correcto (en ambas plataformas)
El panel debe cerrarse por **todas** estas vías, de forma consistente en Android e iOS:
1. Pulsar la **X**.
2. **Arrastrar** el panel hacia abajo lo suficiente.
3. Tocar **fuera** del panel (backdrop).
4. **Escape** (en escritorio).

### Teclado numérico: guardar y cerrar
- Al pulsar **"Aceptar"** en el teclado numérico, debe **guardar el valor Y cerrar el panel** en el mismo gesto (hoy guarda pero no cierra).
- Verifica que el valor se persiste correctamente antes o durante el cierre (que el arreglo no rompa el guardado, que ya funciona).

### Notas de compatibilidad
- El fallo de la **X en iOS** suele venir de cómo Safari maneja los eventos táctiles: asegúrate de que el cierre se dispara con un manejador que funcione en iOS (evita depender solo de eventos que iOS trata distinto; usa el patrón de eventos táctiles/de puntero adecuado). Prueba en Safari real, no solo en el simulador de escritorio.
- El **gesto de arrastrar** debe usar eventos de puntero compatibles con táctil en Android e iOS, con un umbral razonable de distancia/velocidad para cerrar.
- Respeta las `safe-area` (que el asa de arrastre y la X no queden bajo la barra del iPhone) y `prefers-reduced-motion`.

### Criterios de aceptación
- [ ] En Android, el panel se cierra tanto con la X como arrastrando hacia abajo.
- [ ] En iOS, el teclado numérico se cierra con la X.
- [ ] En iOS, pulsar "Aceptar" guarda el valor **y** cierra el panel.
- [ ] En ambas plataformas, el panel se cierra con X, arrastre, toque fuera y Escape, de forma consistente.
- [ ] El valor introducido se sigue guardando correctamente (no se rompe lo que ya iba).
- [ ] Todos los paneles (teclado, reordenar, crear ejercicio) comparten el mismo comportamiento de cierre.

Probado en un iPhone y un Android reales (o Safari/Chrome reales), no solo en escritorio. Cuando termines, enséñame el resultado y espera mi OK.
