# Mejoras 8 — GymTracker PWA (Fase 33)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md`, `MEJORAS-3.md`, `MEJORAS-4.md`, `MEJORAS-5.md`, `MEJORAS-6.md` y `MEJORAS-7.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local.

---

## Fase 33 — Pulido del filtro de ejercicios

Retoques sobre el filtro de categorías que se implementó en la Fase 32. Independientes entre sí.

### 33.1 Aclarar qué filtra el "Todos"
- En el modal de **"Añadir ejercicio"** (y donde se use este filtro), el valor "Todos" es ambiguo: no queda claro que se refiere a la **categoría / grupo muscular** del ejercicio.
- Añade un **label claro** al control, p. ej. **"Grupo muscular"** (preferido, porque las opciones son Pecho, Espalda, Pierna…) o "Categoría". El label debe verse junto o encima del botón de filtro, de modo que se entienda qué se está filtrando aunque esté en "Todos".

### 33.2 Botón "Crear ejercicio nuevo" parece deshabilitado
- En el modal de "Añadir ejercicio", el botón **"+ Crear ejercicio nuevo"** se ve apagado/gris, como si estuviera **deshabilitado**, cuando sí funciona.
- Dale estilo de **botón activo y claramente pulsable** (contraste adecuado, coherente con la estética), para que no parezca inhabilitado.

### 33.3 Filtro junto al buscador en la pantalla de Ejercicios
- En la pantalla **Ejercicios**, coloca el botón de filtro **en la misma fila que el buscador** (a su lado), en vez de debajo.
- El filtro debe tener un **ancho contenido** (solo lo que ocupe su contenido, con un ancho máximo razonable) y el **buscador ocupa el espacio restante**. Que el filtro no se estire de más.
- **Responsive**: en pantallas muy estrechas, si buscador + filtro quedan apretados, que el filtro **pase debajo** del buscador (wrap) para que ninguno se vea espachurrado. Elegante tanto en escritorio como en móvil.
- **No cambies** la disposición del filtro dentro del modal de "Añadir ejercicio" (ahí, debajo del buscador, funciona bien por el ancho del modal). Este cambio de layout es solo para la pantalla de Ejercicios.

### Criterios de aceptación
- [ ] El filtro deja claro que filtra por grupo muscular/categoría (con label), incluso en "Todos".
- [ ] El botón "Crear ejercicio nuevo" se ve activo y pulsable, no deshabilitado.
- [ ] En Ejercicios, el filtro va al lado del buscador con ancho contenido y se reubica debajo en pantallas estrechas.
- [ ] El modal de "Añadir ejercicio" mantiene su disposición actual.

Cuando termines, enséñame el resultado y espera mi OK.
