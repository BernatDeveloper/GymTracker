# Mejoras 9 — GymTracker PWA (Fase 34)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md` … `MEJORAS-8.md`.
> Aplica los puntos en orden y **para al terminar la fase** para que la revise.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, migración de Dexie para cualquier cambio de esquema.

---

## Fase 34 — Ajustes de UI y eliminación de notificaciones

### 34.1 Fondo del icono de la app
- El fondo del icono de la PWA es **demasiado oscuro**.
- Cámbialo por un tono **crema / cálido**, basándote en un color existente de la app (p. ej. el fondo claro de la interfaz o un beige/hueso de la paleta). Que combine con la identidad, no un color aleatorio.
- Actualiza los iconos del `manifest` (192/512, maskable incluido) y, si aplica, el fondo del splash y el `background_color` del manifest para que sean coherentes.

### 34.2 Paneles: no abrir con el teclado del móvil desplegado
- **Problema**: al abrir un panel/bottom sheet que contiene un input, si algún input recibe el **foco automáticamente**, el teclado del móvil (iPhone y Android) se despliega solo y tapa media pantalla.
- **Solución**: que los paneles abran **sin foco automático** en ningún input. El teclado solo debe aparecer cuando el usuario toca un campo a propósito.
- Quita cualquier `autoFocus` / focus programático al montar en estos paneles. Aplícalo a **todos** los paneles/bottom sheets de la app (añadir/crear ejercicio, teclado numérico, filtros, etc.).
- Mantén la accesibilidad: al abrir, el foco puede ir al **contenedor del panel** o a su título (no a un input de texto), para que el lector de pantalla y el cierre con teclado sigan funcionando.

### 34.3 Eliminar la descripción de las rutinas
- Quita el campo **"Descripción"** de las rutinas: del formulario de crear/editar, del modelo (`Routine.description`) y de donde se muestre.
- Hazlo con **migración de Dexie** que elimine/ignore el campo en los datos existentes sin romper nada.
- Revisa el export/import de rutinas (Fases 14 y 30) para que sigan funcionando sin ese campo.

### 34.4 Tema de la app solo en Ajustes
- **Quita** el botón/selector de tema del **menú principal**.
- Déjalo únicamente en **Ajustes**, como una fila con el **icono a la derecha**.
- **Responsive**: si en algún ancho no caben texto + icono en la fila, que hagan **wrap** (el icono baja), en vez de apretarse o cortarse.

### 34.5 Eliminar las notificaciones (recordatorio de entreno y empujón de racha)
Las notificaciones programadas no son fiables en PWA (especialmente en iOS), así que se **retiran** las funciones que dependen de ellas, en lugar de mantener interruptores que prometen avisos que no llegan.

**Qué eliminar:**
- **Recordatorio de entreno** (Fase 13): la sección/ajustes de notificaciones de recordatorio y toda su lógica de programación.
- **Empujón si se rompe la racha** (Fase 13): la notificación que avisa de perder la racha.
- Cualquier otro uso de notificaciones **push/locales** asociado a estas dos funciones.

**Qué conservar (NO tocar):**
- El **modal en pantalla** (Fase 27) que avisa "puedes perder la racha" al **reducir** el objetivo semanal, y el modal de confirmación al **aumentarlo**. Funcionan dentro de la app, no son notificaciones, y se quedan igual.
- El **aviso del cronómetro** (fin de descanso / fin de tiempo de ejercicio) que suena/vibra **con la app abierta**: es audio+vibración en primer plano, no una notificación programada. **Se conserva.**
- La racha, el objetivo semanal y los logros como tales (solo se quita el aviso por notificación de la racha, no la racha).

**Limpieza:**
- Elimina los ajustes de notificaciones huérfanos en Configuración (que no quede una sección vacía o con interruptores sin efecto).
- Quita el **código de permisos de notificación** y de programación (service worker, Periodic Background Sync, etc.) que solo servía para estas funciones. Si el permiso de notificaciones ya no se usa para nada, **no lo pidas**.
- Si había campos en `Settings` para estos recordatorios (hora, días, on/off), retíralos con **migración de Dexie**, sin romper datos existentes.
- Revisa que no queden referencias muertas ni imports sin usar.

### 34.6 Peso corporal como primera opción en Ajustes
- Reordena Ajustes para que **peso corporal** sea la **primera** opción/sección de la pantalla.

### Criterios de aceptación
- [ ] El icono de la app tiene un fondo crema/cálido coherente con la paleta (manifest actualizado).
- [ ] Los paneles abren sin desplegar el teclado; solo aparece al tocar un campo.
- [ ] Las rutinas ya no tienen descripción (formulario, modelo, export/import) y los datos antiguos no se rompen.
- [ ] El tema ya no está en el menú principal; está en Ajustes con el icono a la derecha y hace wrap si no cabe.
- [ ] No existe recordatorio de entreno ni empujón de racha por notificación, ni sus ajustes; no se pide permiso de notificaciones si ya no se usa. El modal en pantalla de racha y el aviso sonoro del cronómetro siguen funcionando, sin código muerto ni campos huérfanos.
- [ ] Peso corporal es la primera opción de Ajustes.

Cuando termines, enséñame el resultado y espera mi OK.
