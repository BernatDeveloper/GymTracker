# Mejoras 5 — GymTracker PWA (Fases 24–30)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md`, `MEJORAS-3.md` y `MEJORAS-4.md`.
> Aplica estas fases **en orden** y **para al terminar cada una** para que la revise antes de seguir.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, y **migración de Dexie para cualquier cambio de esquema**.

---

## Orden y por qué

Ordenadas de menos a más riesgo, agrupando por afinidad. Las dos piezas pesadas (PDF y compartir rutinas) van al final.

1. **Fase 24 — Arreglos rápidos** (recordatorio de exportar, compartir backup).
2. **Fase 25 — Peso corporal** (dato propio + ejercicios de peso corporal).
3. **Fase 26 — PRs y librería de ejercicios** (buscador + accesibilidad).
4. **Fase 27 — Objetivo semanal con avisos**.
5. **Fase 28 — Logros como sección propia** (reorganiza pantallas).
6. **Fase 29 — Compartir el entreno en PDF** (pieza pesada).
7. **Fase 30 — Compartir rutinas entre usuarios** (pieza pesada).

---

## Fase 24 — Arreglos rápidos

### 24.1 El recordatorio de exportar debe exportar de verdad
- **Bug**: el aviso de la Home "Hace tiempo que no haces copia — Exportar" no exporta; lleva a Ajustes (y ni siquiera a la sección de exportar).
- Corrige: el botón "Exportar" del recordatorio debe **disparar la exportación directamente** ahí mismo (la misma acción de la Fase 14.2), sin navegar a Ajustes.

### 24.2 Compartir la copia de seguridad (Drive, correo, WhatsApp)
- **Bug**: al compartir el backup no aparecen apps como Drive, correo o WhatsApp.
- Usa la **Web Share API con archivos** (`navigator.share({ files: [...] })`) pasando el JSON como un `File` real (con `type` adecuado, p. ej. `application/json`), previa comprobación con `navigator.canShare({ files })`.
- Si el dispositivo no soporta compartir archivos, cae a la descarga clásica (Fase 14).
- Verifica en móvil real que aparecen las apps del sistema (Drive, correo, WhatsApp…).

---

## Fase 25 — Peso corporal

### 25.1 Registrar el peso corporal
- Permite guardar tu **peso corporal** con un historial de valores fechados (para poder graficar la evolución más adelante). Nueva tabla o entidad, con su migración de Dexie.
- Un sitio claro para introducirlo/actualizarlo (Ajustes o Perfil, y opcionalmente un acceso rápido). Muestra el valor actual.

### 25.2 Ejercicios de peso corporal (con peso extra)
- Añade soporte para ejercicios de **peso corporal**: usan tu peso corporal actual como carga base **automáticamente**.
- Permite **sumar lastre** (p. ej. +20 kg en dominadas) o **restar asistencia** (goma/máquina, p. ej. −15 kg).
- El **volumen y los PRs** se calculan sobre la **carga total real** = peso corporal + extra (el extra puede ser negativo).
- Modela esto en el ejercicio (p. ej. un flag `isBodyweight` junto al `kind`) y en el `SetLog` (guarda el peso corporal usado en ese momento + el extra, para que el histórico sea correcto aunque tu peso cambie después). Migración de Dexie.
- Si no hay peso corporal registrado y se usa un ejercicio de peso corporal, pídelo con un aviso amable.

---

## Fase 26 — PRs y librería de ejercicios

### 26.1 Buscador en PRs
- Sustituye el filtro actual de la pantalla de PRs por un **buscador por título de ejercicio** (campo de texto que filtra la lista según escribes).

### 26.2 Librería de ejercicios más accesible
- Haz la **librería de ejercicios** fácil de alcanzar desde varios puntos de la app (p. ej. en el menú/navegación principal y como acceso directo desde donde tenga sentido: al crear rutina, al añadir/sustituir ejercicio, etc.).
- Objetivo: que consultar y gestionar ejercicios no esté escondido; acceso claro y repetido en los sitios naturales.

---

## Fase 27 — Objetivo semanal con avisos

Al tocar el objetivo semanal (Fase 12.2), añade confirmaciones para evitar cambios accidentales, con los diálogos custom (Fase 17):

- Si **reduces** los días objetivo: aviso de que **puedes perder la racha** actual, con confirmación.
- Si **aumentas** los días objetivo: modal de **confirmación** ("¿Seguro? Vas a subir tu objetivo a X días"), por si se pulsa sin querer.
- Solo confirma cuando el valor cambia de verdad; no molestes si se queda igual.

---

## Fase 28 — Logros como sección propia

Reorganización de pantallas. Objetivo: sacar los PRs de la Home y agrupar PRs + logros en una pestaña.

### 28.1 Nueva pestaña "Logros"
- Renombra/convierte la pestaña actual de **PRs** en **"Logros"**, con dos secciones dentro:
  - **Récords (PRs)**: igual que ahora (con el buscador de la Fase 26.1).
  - **Logros**: lista con estado **completado / bloqueado** (checks), mostrando progreso donde aplique.
- **Quita los PRs de la Home** (ahora viven en esta pestaña). Reajusta la Home para que no quede hueca.

### 28.2 Ampliar el catálogo de logros
- Parte de los logros que ya existan y **añade más**, en varias familias: constancia (rachas de X semanas), volumen total acumulado, número de entrenos (10, 50, 100…), primer PR y nº de PRs, cumplir el objetivo semanal N veces, primer ejercicio de peso corporal, etc.
- Calcúlalos/cachéalos de forma consistente (migración de Dexie si guardas su estado). Al desbloquear uno nuevo, un aviso breve y celebratorio (reutiliza el patrón del "nuevo PR").

---

## Fase 29 — Compartir el entreno en PDF

Pieza pesada. El objetivo es que compartir un entreno sea **currado**, no dos datos sueltos.

- Genera un **PDF** que reproduzca (casi) la **vista del resumen final del entreno**: nombre de la rutina, fecha, duración, volumen total y por grupo muscular, PRs conseguidos, comparativa vs. la vez anterior, y el detalle de ejercicios/series.
- Debe poder compartirse:
  - **Al terminar** el entreno (desde la pantalla de resumen).
  - **Desde el historial**: botón de **compartir** en cada entreno pasado.
- Compartir con la **Web Share API con archivos** (mismo enfoque que 24.2); fallback a descarga si no se puede compartir.
- Sugerencia técnica: genera el PDF en cliente (p. ej. `jspdf`, o renderizar la vista a imagen con `html2canvas` y volcarla a PDF). Cuida que quede legible y con la estética de la app; respeta márgenes y que no se corte contenido.
- Mantén la marca discreta (logo/nombre GymTracker) en el PDF.

---

## Fase 30 — Compartir rutinas entre usuarios

Pieza pesada. Permitir que un usuario envíe sus **rutinas + ejercicios** a otro, que las importa junto a las suyas sin tocar su historial ni sus PRs.

### 30.1 Exportar rutinas
- Exporta **solo rutinas y sus ejercicios** (no historial, no PRs, no ajustes, no peso corporal).
- Formato propio identificable (con `type`/marca y versión de esquema) para distinguirlo del backup completo (Fase 14).
- Compartible con la Web Share API (Drive, correo, WhatsApp…) y como archivo.

### 30.2 Importar rutinas (sin colisiones)
- Al importar, **genera UUID nuevos** para rutinas y ejercicios importados (nunca reutilices ids del emisor), para que no choquen con los del receptor.
- **Nombres duplicados** (el receptor puede tener ya "Press banca", o incluso dos): al importar, muestra un **resumen previo** que:
  - Por defecto **reutilice** el ejercicio existente del receptor cuando el nombre coincida (no duplicar su catálogo), vinculando la rutina importada a ese ejercicio.
  - Permita, como alternativa, **importar como copia** con un sufijo claro (p. ej. "Press banca (importado)") si el usuario prefiere no mezclarlos.
  - Deje decidir por cada coincidencia (o aplicar "a todos") de forma sencilla.
- Los ejercicios que no existan en el receptor se crean nuevos.
- Nada de esto toca el historial, los PRs ni el peso corporal del receptor. Todo dentro de una transacción de Dexie (atómico).

### 30.3 Validación
- Valida el archivo antes de importar (que sea del tipo "rutinas", versión compatible); si no, avisa con claridad en vez de importar a medias.

---

## Criterios de aceptación

- [ ] El botón "Exportar" del recordatorio de la Home exporta ahí mismo, sin ir a Ajustes.
- [ ] Compartir el backup ofrece Drive/correo/WhatsApp en móvil real.
- [ ] Puedo registrar mi peso corporal y los ejercicios de peso corporal lo usan solo, admitiendo lastre (+) o asistencia (−); volumen y PRs salen sobre la carga total.
- [ ] La pantalla de PRs tiene buscador por título; la librería de ejercicios es accesible desde varios sitios.
- [ ] Cambiar el objetivo semanal avisa al reducir (racha) y confirma al aumentar.
- [ ] Existe la pestaña "Logros" con PRs y logros (con checks); los PRs ya no están en la Home; hay más logros.
- [ ] Puedo compartir un PDF currado del entreno al terminar y desde el historial.
- [ ] Puedo compartir mis rutinas+ejercicios y otro usuario las importa junto a las suyas sin tocar su historial/PRs, resolviendo nombres duplicados y con ids nuevos.

Empieza por la **Fase 24**. Cuando la termines, enséñamela y espera mi OK.
