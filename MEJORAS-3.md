# Mejoras 3 — GymTracker PWA (Fase 22)

> Continuación de `PROMPT.md`, `MEJORAS.md`, `PERSISTENCIA.md` y `MEJORAS-2.md`.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, estética de gimnasio, datos en local, migración de Dexie para cualquier cambio de esquema.

---

## Fase 22 — Arreglo del cronómetro en ejercicios de tiempo

### El problema (bug)

En los ejercicios por tiempo (`kind: 'time'`), al terminar el **descanso** del ejercicio anterior, el cronómetro del ejercicio de tiempo:

1. **Arranca automáticamente**, sin que el usuario lo decida.
2. **No empieza en 0**: hereda el valor al que había llegado el cronómetro de descanso. Es decir, el temporizador del ejercicio y el del descanso están **compartiendo estado** en lugar de ser independientes.

### Causa raíz a corregir (importante)

El temporizador del descanso y el cronómetro ascendente del ejercicio de tiempo **deben ser estados totalmente independientes**. El cronómetro del ejercicio tiene que inicializarse **siempre en 0** con su propia marca de tiempo de inicio (`Date.now()` propio), sin leer ni reutilizar el estado del temporizador de descanso.

- No basta con añadir el botón de inicio: arregla primero el aislamiento de estado, o el ejercicio seguiría empezando por el número equivocado.
- Al terminar el descanso, el flujo debe quedar **en pausa** esperando al usuario, no lanzar nada solo.

### Comportamiento deseado

Para una serie de un ejercicio de tiempo:

1. Al llegar al ejercicio (tras el descanso o al empezarlo), el cronómetro se muestra **en 0 y detenido**. Aparece un botón **"Empezar"**.
2. Al pulsar "Empezar", si la cuenta atrás de preparación está activa, se muestra una **cuenta atrás para prepararte** (por defecto **3 s**: "3… 2… 1…"), visible y grande. Si está desactivada (0 s), se salta este paso.
3. Al terminar la preparación, arranca el **cronómetro ascendente del ejercicio desde 0**.
4. Al alcanzar la **duración objetivo**, emite **pitido + vibración** (mismo aviso que el fin del descanso, Fase 19) pero **sigue corriendo** hasta que el usuario pulse "Completar serie".
5. Al completar, registra la **duración real** en el `SetLog` y pasa al descanso como corresponda.

### Ajuste configurable (nuevo)

- Añade a `Settings` un campo para la **cuenta atrás de preparación** de los ejercicios de tiempo (p. ej. `timePrepCountdownSeconds`), con su **migración de Dexie**.
- Rango: **mínimo 0 = desactivado** (sin cuenta atrás, arranca directo al pulsar "Empezar"), **máximo 10 s**.
- Valor por defecto: **3 s**.
- Control en **Ajustes** (stepper o slider) con las unidades claras y el caso "desactivado" bien indicado cuando esté en 0.

### Detalles

- Durante la cuenta atrás de preparación, opcionalmente un tic sutil por segundo y una señal distinta al arrancar; respeta las limitaciones de iOS (sin vibración, audio bloqueado hasta la primera interacción) y `prefers-reduced-motion`.
- Asegúrate de que, si el usuario cancela o sale, el estado del cronómetro se limpia y no contamina la siguiente serie ni el descanso.
- Revisa que este arreglo no rompa los ejercicios por repeticiones (su flujo no cambia).

### Criterios de aceptación

- [ ] El cronómetro del ejercicio de tiempo empieza **siempre en 0**, nunca hereda el tiempo del descanso.
- [ ] El ejercicio de tiempo **no arranca solo**: espera al botón "Empezar".
- [ ] Al pulsar "Empezar" hay una cuenta atrás de preparación (si está activa) y luego arranca el cronómetro desde 0.
- [ ] Al llegar al tiempo objetivo suena/vibra y el cronómetro sigue hasta "Completar serie", guardando el tiempo real.
- [ ] En Ajustes puedo configurar la preparación entre 0 (desactivada) y 10 s; por defecto 3 s.
- [ ] Los ejercicios por repeticiones siguen funcionando igual.

Cuando termines, enséñame el resultado y espera mi OK.
