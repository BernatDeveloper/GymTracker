# Mejoras 11 — GymTracker PWA (Fase 36)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md` … `MEJORAS-10.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, datos en local.

---

## Fase 36 — Altura fija del panel en los buscadores (no esconderse tras el teclado)

### El problema
Los paneles que tienen un **buscador** (filtrar ejercicios por nombre, etc.) tienen **altura ajustada al contenido**. Cuando el filtro **no devuelve resultados**, el panel se encoge tanto que queda **más bajo que el teclado y se esconde detrás** de él.

### La solución
Dar a estos paneles una **altura fija/estable del propio panel** (NO relativa al teclado), de modo que mantengan siempre el mismo alto tengan 0 resultados o muchos. Así el panel nunca queda por debajo del teclado.

- Fija una **altura propia del panel** (p. ej. un porcentaje del viewport, tipo **75–85%**), usando la **misma unidad estable de la Fase 35.1** (`svh`/`lvh` o la estrategia del panel que ya funciona), para que **no reaccione al teclado**.
- **Importante**: la referencia es la **altura del panel**, no la del teclado. La altura del teclado no se puede leer de forma fiable; no intentes calcularla.
- La **lista de resultados hace scroll vertical** dentro de esa altura fija.
- Si **no hay resultados**, muestra un **estado vacío** ("Sin resultados" o similar) dentro del panel, que sigue **visible por encima del teclado**.

### Beneficio extra
Con altura fija, el panel deja de **"saltar" de tamaño** mientras escribes y cambian los resultados (efecto molesto que probablemente ocurre ahora).

### Alcance
- Aplícalo a **todos los paneles con buscador** de la app.
- Mantén la coherencia con el comportamiento del teclado ya arreglado (Fase 35.1): el teclado se superpone y el panel no se comprime.
- No rompas el autofocus (Fase 34.2): abrir el panel sigue sin desplegar el teclado.

### Criterios de aceptación
- [ ] Con 0 resultados, el panel del buscador **no se esconde** tras el teclado.
- [ ] El panel **no cambia de tamaño** al escribir y variar los resultados (altura estable).
- [ ] La lista interna hace scroll dentro de la altura fija; sin resultados se ve un estado vacío por encima del teclado.
- [ ] Se mantiene el teclado superpuesto (Fase 35.1) y el sin-autofocus (Fase 34.2).
- [ ] Verificado en Android e iOS reales.

Cuando termines, enséñame el resultado y espera mi OK.
