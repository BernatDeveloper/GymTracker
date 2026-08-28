# Mejoras 6 — GymTracker PWA (Fase 31)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md`, `MEJORAS-3.md`, `MEJORAS-4.md` y `MEJORAS-5.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, migración de Dexie para cualquier cambio de esquema.

---

## Fase 31 — Pulido y correcciones

Ajustes de claridad, diseño y responsive. Puedes hacerlos en este orden; son mayormente independientes.

### 31.1 Botón de importar rutinas más claro
- El botón nuevo de la pantalla de rutinas para importar rutinas externas **no se entiende**.
- Renómbralo a algo explícito como **"Importar rutinas"** (con icono de importar). Que quede claro que sirve para traer rutinas de otro usuario/archivo.

### 31.2 Botón para exportar TODAS las rutinas
- Añade un botón para **exportar todas las rutinas de una vez** (no solo una).
- Reutiliza el mismo formato y lógica del compartir rutinas (Fase 30): mismo tipo de archivo "rutinas", con todas las rutinas + sus ejercicios, UUID e integridad como ya está definido. No dupliques lógica; generaliza la exportación a "una o varias rutinas".
- Compartible con Web Share API / descarga, igual que el resto.

### 31.3 Pantalla de Logros: retoques
- En la pantalla de Logros, renombra la sección **"Récords"** a **"PRs"**.
- **Quita el filtro** "Más recientes / Por nombre" de esa pantalla (el buscador por título de la Fase 26.1 ya cubre la búsqueda).

### 31.4 Rediseñar la sección de peso corporal en Configuración
- En Configuración, la sección de **peso corporal** reutiliza el componente del teclado numérico del entreno y **queda mal** (ver captura: los `±0.5 / ±1 / ±5` y el botón "Guardar" descolocados).
- Rediséñala como un bloque propio y limpio, coherente con la estética de Ajustes: campo de peso claro, incremento sencillo, botón "Guardar" bien integrado y "Última actualización" discreto. No reutilices el teclado del entreno aquí si desentona; haz un control adecuado a Ajustes.

### 31.5 Bug: doble descarga al compartir una rutina (en ordenador)
- Al compartir una rutina desde **escritorio**, el archivo **se descarga dos veces**.
- Causa probable: en escritorio no hay Web Share con archivos y el **fallback a descarga se dispara dos veces** (handler duplicado, o se intenta `share`, falla y descarga, además de un fallback ya lanzado).
- Arréglalo para que **descargue una sola vez**: comprueba `navigator.canShare({ files })` una vez y elige **una** vía (compartir **o** descargar), sin encadenar ambas ni registrar el handler dos veces. Verifica en escritorio y en móvil.

### 31.6 Ejercicios de peso corporal por defecto en el seed
- Revisa el catálogo de ejercicios que vienen por defecto (seed) y marca como **peso corporal** los que lo son (p. ej. fondos de tríceps, dominadas, flexiones, fondos en paralelas, zancadas sin peso, plancha si aplica, etc.).
- Que salgan ya configurados como `isBodyweight` para que usen el peso corporal automáticamente (Fase 25.2). Aplícalo vía migración/actualización del seed sin romper datos existentes.

### 31.7 Quitar "Librería de ejercicios" de la Home
- Elimina el acceso a **"Librería de ejercicios" de la Home**: ya está en la barra de navegación (Fase 26.2). Reajusta la Home para que no quede hueco.

### 31.8 Bug: scroll horizontal en el Historial (móvil)
- En la pantalla de **Historial**, en anchos pequeños (móvil) aparece un **leve scroll horizontal** que no debería estar.
- Localiza el elemento que desborda (un ancho fijo, un `min-width`, padding/margen negativo, o un contenedor que se sale) y corrígelo. Objetivo: **sin scroll horizontal** en 320–430px. Comprueba con las herramientas de desarrollo que ningún hijo excede el ancho del viewport.

### 31.9 Botones de la card de rutina: recolocar antes
- En las cards de rutina, los botones **Editar / Duplicar / Compartir / Borrar** se **amontonan/colapsan** en cierto punto antes de reorganizarse (ver captura).
- Ajusta el punto de reflow para que **pasen a varias filas (wrap) o a su disposición compacta antes** de que se vean apretados. Deben verse cómodos en todo el rango de anchos de móvil, sin quedar pegados ni cortados.

### Criterios de aceptación
- [ ] El botón de importar rutinas se entiende ("Importar rutinas").
- [ ] Existe un botón para exportar todas las rutinas, reutilizando el formato de la Fase 30.
- [ ] En Logros: la sección se llama "PRs" y no está el filtro "Más recientes / Por nombre".
- [ ] La sección de peso corporal en Configuración se ve limpia y coherente, sin el teclado del entreno descolocado.
- [ ] Compartir una rutina en escritorio descarga el archivo una sola vez.
- [ ] Los ejercicios de peso corporal del seed vienen marcados como tal por defecto.
- [ ] La Home ya no muestra "Librería de ejercicios".
- [ ] El Historial no tiene scroll horizontal en móvil.
- [ ] Los botones de la card de rutina se recolocan a tiempo y no se amontonan en ningún ancho.

Cuando termines, enséñame el resultado y espera mi OK.
