# Mejoras 12 — GymTracker PWA (Fases 37–41)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md` … `MEJORAS-11.md`.
> Aplica estas fases **en orden** y **para al terminar cada una** para que la revise antes de seguir.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, **migración de Dexie para cualquier cambio de esquema**.

> Filosofía de esta tanda: la app debe **ayudar a entrenar mejor** (progresar, estar cómodo), NO convertirse en red social. Nada de chats, feeds ni funciones sociales. Todo lo que se añada debe ser **accionable y útil**, no estadística de adorno.

---

## Orden y por qué

1. **Fase 37 — Ajustes rápidos** (filtros, categoría heredada, orden de rutinas, logros).
2. **Fase 38 — Ejercicios unilaterales** (cambio de modelo; va antes de tocar PRs/estadísticas).
3. **Fase 39 — Referencia en vivo durante el entreno** (última vez + PR).
4. **Fase 40 — PRs: filtro por categoría + tabla de RMs**.
5. **Fase 41 — Estadísticas útiles** (las que cambian cómo entrenas).

---

## Fase 37 — Ajustes rápidos

### 37.1 Filtro por categoría en PRs
- Añade a la pantalla de PRs un **filtro por grupo muscular/categoría** (además del buscador por título que ya existe). Reutiliza el patrón de filtro de modal de la Fase 32.

### 37.2 Más logros
- Amplía el catálogo de logros (Fase 28.2) con más hitos útiles: p. ej. nº de entrenos (25/100/250), volumen total acumulado, primer ejercicio de peso corporal, primer unilateral, mantener el objetivo semanal N semanas seguidas, primer PR en X ejercicios distintos, etc. Con estado completado/bloqueado.

### 37.3 Ordenar las rutinas
- Permite **reordenar las rutinas** manualmente (arrastrar), y que el orden se guarde y respete en toda la app. Reutiliza el patrón de arrastre de la Fase 21. Añade el campo de orden con migración de Dexie.

### 37.4 Ejercicios: heredar la categoría del filtro al crear
- En la pantalla de **Ejercicios**, si hay un filtro de categoría activo (p. ej. "Hombro") y pulsas **crear ejercicio**, que el nuevo ejercicio venga con esa **categoría preseleccionada** (Hombro), en vez de la de por defecto. El usuario puede cambiarla igualmente.

### 37.5 Filtros de la misma altura
- En Ejercicios, el campo **"Buscar ejercicio"** es **más alto** que el filtro de categoría de al lado. Iguala la **altura de ambos** para que queden alineados y consistentes.

---

## Fase 38 — Ejercicios unilaterales

Soporte para ejercicios que se hacen **por lados** (izquierda/derecha), útil para detectar descompensaciones. Aplica tanto a ejercicios de **repeticiones** como de **tiempo**.

### 38.1 Modelo y creación
- Al crear/editar un ejercicio, añade una opción **"Ejercicio unilateral"** (por lados), disponible para tipo repeticiones y tipo tiempo. Flag en el modelo + migración de Dexie.

### 38.2 Registro por lados
- Diseño que **no moleste**: por defecto el registro es normal (un solo valor). Si el ejercicio es unilateral, la serie permite registrar **izquierda y derecha por separado** (peso/reps o duración de cada lado).
- Guarda ambos lados en el `SetLog` (estructura que soporte izq/der). El histórico debe quedar bien.

### 38.3 En PRs y estadísticas
- Los PRs y las estadísticas de un ejercicio unilateral deben tener sentido por lado (o al menos no romperse). Como mínimo, no mezclar izq/der en un mismo número engañoso. Si es simple, muestra el mejor de cada lado.

---

## Fase 39 — Referencia en vivo durante el entreno

La mejora más útil de esta tanda: mientras haces una serie, ver qué hiciste antes te ayuda a progresar sin salir a mirar el historial.

- En la pantalla de entreno, en el ejercicio en curso, muestra de forma **discreta pero visible**:
  - **La última vez**: qué peso × reps (o duración) hiciste la vez anterior en ese ejercicio (p. ej. "Última vez: 3×8 · 40 kg").
  - **El PR / mejor marca** de ese ejercicio (p. ej. "PR: 45 kg").
- Para ejercicios unilaterales, muéstralo por lado si aplica.
- Datos sacados del historial y de los PRs ya guardados; no inventes nada si no hay datos previos (muestra "primera vez" o similar).
- Que no estorbe el registro de la serie; información de apoyo, no protagonista.

---

## Fase 40 — PRs: tabla de RMs

- En el detalle de cada ejercicio (en PRs), muestra una **tabla de repeticiones máximas estimadas**: 1RM, 3RM, 5RM, 8RM, 10RM (o similar), calculada a partir de las mejores series registradas.
- Usa la **fórmula de Epley** por defecto (`1RM = peso × (1 + reps/30)`, y la inversa para estimar el peso a N reps). No añadas selector de fórmula: mantenlo simple.
- Objetivo: que sea **accionable** ("para 5 reps deberías mover ~X kg"), no un número abstracto.
- Deja claro que son **estimaciones**. Solo para ejercicios con peso y reps (no aplica a los de tiempo).

---

## Fase 41 — Estadísticas útiles

Solo las que **cambian cómo entrenas**. Nada de gráficos de adorno.

### 41.1 Progresión por ejercicio
- Gráfico de evolución en el tiempo del **peso máximo / 1RM estimada** (y/o volumen) de un ejercicio concreto. Es lo más motivador: ver la línea subir.

### 41.2 Volumen por grupo muscular
- Vista del **volumen por grupo muscular por semana** (o series por grupo), para detectar **descompensaciones** (p. ej. mucho pecho, poca pierna). Accionable: ayuda a equilibrar el entrenamiento.

### 41.3 Constancia
- Resumen de **constancia**: entrenos por semana/mes y racha, idealmente con un mapa de calor de calendario. Refuerza el hábito.

### Notas
- Reutiliza librería de gráficos ligera y que encaje con la estética (respeta modo claro/oscuro).
- Todo se calcula de los datos ya guardados; no añadas datos nuevos solo para graficar.
- Colócalo donde tenga sentido (una pestaña/sección de "Progreso" o dentro del detalle de ejercicio), sin recargar la Home.

---

## Criterios de aceptación

- [ ] PRs tiene filtro por categoría además del buscador.
- [ ] Hay más logros, con estado completado/bloqueado.
- [ ] Puedo reordenar las rutinas y el orden se respeta.
- [ ] Al crear ejercicio con un filtro de categoría activo, se hereda esa categoría.
- [ ] "Buscar ejercicio" y el filtro de categoría tienen la misma altura.
- [ ] Puedo marcar un ejercicio como unilateral (reps y tiempo) y registrar izq/der por separado.
- [ ] Durante el entreno veo la última vez y el PR del ejercicio en curso.
- [ ] En PRs veo una tabla de RMs estimadas (Epley) accionable, marcada como estimación.
- [ ] Hay estadísticas útiles: progresión por ejercicio, volumen por grupo muscular y constancia.
- [ ] Nada de esto añade funciones sociales; todo es de ayuda al entrenamiento.

Empieza por la **Fase 37**. Cuando la termines, enséñamela y espera mi OK.
