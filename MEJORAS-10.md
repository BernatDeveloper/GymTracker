# Mejoras 10 — GymTracker PWA (Fase 35)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md`, `MEJORAS-2.md` … `MEJORAS-9.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, datos en local.

---

## Fase 35 — Ajustes de los paneles de input

### 35.1 El teclado debe superponerse al panel, no comprimirlo

**El problema**
Ya está resuelto el autofocus (Fase 34.2): los paneles abren sin desplegar el teclado. Pero queda **otro problema distinto** al escribir:

- En algunos paneles (p. ej. **"Nuevo ejercicio"**), al tocar un input (como "Nombre") y aparecer el teclado del móvil, el **panel se desplaza/comprime hacia arriba** como si el teclado formara parte del contenido y hubiera que encoger el panel para caber.
- El comportamiento **deseado** es que el teclado **se superponga por encima** del panel, sin encogerlo — como ya ocurre bien en el panel de **"Añadir ejercicio en una rutina"**.

**Causa probable**
Un panel se comporta bien y otro mal casi siempre por **cómo se calcula su altura respecto al viewport cuando aparece el teclado**:

- Unidades como **`dvh`** (dynamic viewport height) o `100vh` atado al área visible **se encogen** con el teclado → el panel se comprime.
- Unidades como **`svh` / `lvh`** o una altura/estrategia que **no** reacciona al teclado → el teclado se superpone y el panel se queda quieto.

También puede ser que el panel que funciona use el **componente de bottom sheet correcto** (el de la Fase 23) y el que falla no.

**Qué hacer**
1. **Toma como referencia el panel que ya funciona** ("Añadir ejercicio en una rutina"): identifica cómo gestiona la altura y el viewport, y **replica ese mismo enfoque** en los paneles que fallan (empezando por "Nuevo ejercicio").
2. Unifícalo: idealmente **todos** los paneles/bottom sheets deben compartir el mismo componente base y la misma estrategia de altura, para que se comporten igual.
3. Ajusta las unidades de altura para que el panel **no se encoja con el teclado** (evita `dvh`/`100vh` reactivos para la altura del panel; usa `svh`/`lvh` o una altura estable, según lo que use el panel bueno). El teclado debe **superponerse**.
4. Asegúrate de que el **input enfocado siga siendo visible** (que el teclado no lo tape): si hace falta, que el contenido interno del panel haga scroll para dejar el campo a la vista, pero **sin comprimir el panel entero**.

**Detalles**
- Revisa también el meta viewport (`interactive-widget` / `viewport-fit=cover`) por si influye en cómo el navegador trata el teclado; alinéalo con el comportamiento del panel que funciona.
- Prueba en **Android e iOS reales**, tocando un input dentro del panel y comprobando que el teclado se superpone y el campo sigue visible.
- No rompas el arreglo del autofocus (Fase 34.2): abrir el panel sigue sin desplegar el teclado; esto solo cambia qué pasa **cuando el usuario toca un campo**.

### 35.2 Label en el buscador del panel "Añadir ejercicio"
- En el panel **"Añadir ejercicio"** (editor de rutinas), el campo de búsqueda **no tiene label**, mientras que el filtro de debajo sí ("Grupo muscular"). Queda inconsistente.
- Añade un **label** encima del buscador, p. ej. **"Buscar ejercicio"**, con el mismo estilo que el label "Grupo muscular".
- Aplícalo de forma **consistente** allí donde aparezca este buscador sin label (p. ej. también en la pantalla de Ejercicios si procede), para que todos los campos tengan su etiqueta.
- Mantén accesibilidad: el label debe estar asociado al input (`label`/`for` o `aria-label`).

### 35.3 Reducir el tamaño de la mancuerna del logo (en TODOS los logos e iconos)
- En el logo ("GYMTRACKER"), la **mancuerna** ocupa demasiado.
- Redúcela **un poco** (no drásticamente): que quede algo más pequeña y equilibrada respecto al texto/marca, manteniendo la proporción.

Aplícalo en **dos frentes**:

**A) Logos dentro de la app (CSS/componente, si contiene):**
- Header/navbar, splash screen, pantalla de carga, "Acerca de"/Ajustes, el PDF del entreno (Fase 29) y cualquier otro sitio donde se use.
- Si el logo es un componente reutilizable, cámbialo ahí una vez para que se propague; si hay copias sueltas, actualízalas todas para que queden idénticas.

**B) Iconos e imágenes de marca (archivos que hay que regenerar):**
- El **favicon** (pestaña del navegador).
- Los **iconos del `manifest`** (192×192, 512×512 y el **maskable**).
- El icono de **apple-touch-icon** (pantalla de inicio en iOS).
- Cualquier imagen de marca usada como icono, splash o preview.
- Regenera estos archivos (PNG/SVG) con la mancuerna ya reducida, sustituyendo los actuales, y comprueba que el `manifest` y las etiquetas del `<head>` apuntan a los nuevos. Ten en cuenta el **safe zone** del icono maskable (que la marca no quede recortada).
- Recuerda: en el móvil, el icono instalado no se actualiza solo; hará falta reinstalar la PWA para verlo (esto es para el usuario, no para el código).

### Criterios de aceptación
- [ ] Al escribir en un input de un panel (p. ej. "Nuevo ejercicio"), el teclado se **superpone** y el panel **no se comprime** hacia arriba.
- [ ] El comportamiento es **igual** en todos los paneles (mismo que el de "Añadir ejercicio en una rutina").
- [ ] El input enfocado sigue visible por encima del teclado.
- [ ] Se mantiene el arreglo de autofocus (abrir el panel no despliega el teclado).
- [ ] El buscador del panel "Añadir ejercicio" tiene un label claro ("Buscar ejercicio"), coherente con "Grupo muscular".
- [ ] La mancuerna es algo más pequeña y equilibrada en TODO: logos dentro de la app, favicon, iconos del manifest (incl. maskable) y apple-touch-icon.
- [ ] Verificado en Android e iOS reales.

Cuando termines, enséñame el resultado y espera mi OK.
