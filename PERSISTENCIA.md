# Persistencia y seguridad de datos — GymTracker PWA (Fases 14–15)

> Continuación de `PROMPT.md` y `MEJORAS.md`. La app y sus mejoras (Fases 0–13) ya están construidas.
> Objetivo: que **no se puedan perder rutinas ni sesiones "así como así"**.
> Mantén las reglas de `CLAUDE.md`: pnpm, TypeScript, mobile-first, datos en local. Todo cambio de esquema pasa por una **migración de Dexie** (ya existe la infraestructura de la Fase 8.1).

---

## Contexto: por qué hace falta esto

Los datos viven en **IndexedDB**, dentro del navegador del dispositivo. Persisten entre sesiones, pero el navegador **puede borrarlos** en varios casos: limpieza manual de datos de navegación, *eviction* automática por falta de espacio, desinstalar la PWA, o (en iOS/Safari) por inactividad prolongada. Ninguna capa por sí sola es suficiente, así que montamos **dos**:

1. **Almacenamiento persistente** → evita la eviction automática por espacio.
2. **Backup exportable fuera del navegador** → la red de seguridad real ante cualquier otro caso.

La sincronización en la nube (Fase 15) es la solución definitiva pero opcional, porque cambia la naturaleza de la app.

**Prioriza esto:** trata la Fase 14 como funcionalidad central, no como pulido.

---

## Fase 14 — Persistencia local y backup

Añade un campo `lastBackupAt?: number` a `Settings` (con su migración de Dexie). El resto de la fase no toca el esquema.

### 14.1 Almacenamiento persistente (`storage.persist`)
- Al arrancar (y tras un gesto del usuario si el navegador lo exige), llama a `navigator.storage.persist()` para pedir que los datos queden protegidos frente a la eviction automática.
- Consulta el estado con `navigator.storage.persisted()` y el uso/cuota con `navigator.storage.estimate()`.
- En **Ajustes**, muestra una sección "Seguridad de datos" con:
  - Estado: "Datos protegidos: Sí/No" y un botón para solicitar la protección si no está concedida.
  - Espacio usado / disponible (de `estimate()`).
- Deja claro en la UI qué protege y qué no: **protege del borrado automático por espacio, pero NO** de que el usuario limpie los datos del navegador o desinstale la app. Por eso hace falta el backup.

### 14.2 Exportar copia de seguridad (JSON)
- Serializa **todas** las tablas de Dexie (`exercises`, `routines`, `sessions`, `records`, `settings` y cualquier otra) en un único objeto JSON con metadatos: `schemaVersion` (versión de Dexie), `appVersion`, `exportedAt`.
- Descarga el archivo con nombre fechado, p. ej. `gymtracker-backup-2026-08-08.json`.
- Usa la **File System Access API** (`showSaveFilePicker`) donde exista para elegir dónde guardar; si no, cae a descarga clásica (Blob + enlace).
- Registra `lastBackupAt` al completar la exportación.

### 14.3 Importar / restaurar copia
- Selector de archivo → parsear y **validar** la estructura y el `schemaVersion`.
- Si el backup viene de un esquema anterior, transfórmalo con las mismas migraciones que usa la app; si es incompatible, avisa con claridad en vez de importar a medias.
- Ofrece dos modos, con confirmación previa:
  - **Reemplazar** (por defecto, el seguro): vacía las tablas y restaura el backup. Advertencia clara de que se perderán los datos actuales.
  - **Combinar** (opcional): añade lo que falte por `id`, sin duplicar lo existente.
- Ejecuta la restauración dentro de una **transacción de Dexie** para que sea atómica (todo o nada); si algo falla, no debe quedar la base a medio importar.

### 14.4 Compartir el backup fuera del navegador
- Además de guardar en disco, permite **compartir** el archivo JSON con la Web Share API (`navigator.share` con `files`), para enviarlo a Google Drive, correo, etc. desde la hoja de compartir del móvil.
- Es el camino pragmático para llevar la copia a la nube sin integrar OAuth ni la API de Drive.
- Donde `navigator.share` no soporte archivos, cae a la descarga de 14.2.

### 14.5 Recordatorio de copia de seguridad
- Usando `lastBackupAt`, si ha pasado un umbral (p. ej. X entrenos nuevos o Y días sin copia), muestra un aviso **discreto y no intrusivo**: "Hace tiempo que no haces copia — Exportar ahora".
- No insistas: un aviso a la vez, descartable, y que no aparezca justo si acaba de hacer copia.
- Umbral configurable en Ajustes.

---

## Fase 15 — (Opcional) Sincronización en la nube

Solo si quieres que los datos **nunca** dependan de un dispositivo y poder usar la app en varios. Cambia la naturaleza de la app (deja de ser 100% local, requiere cuenta/login y una dependencia de servicio), por eso va aparte y es opcional.

- Recomendado: **Dexie Cloud** (`dexie-cloud-addon`), porque es sincronización pensada para Dexie y sería el cambio más natural sobre lo que ya existe; tiene plan gratuito.
- Implica: crear la base en Dexie Cloud, añadir el addon, gestionar autenticación de usuario y resolución de conflictos entre dispositivos.
- Mantén el **backup manual (Fase 14) también** aquí: la sync no sustituye tener una copia propia.
- Alternativas si prefieres otro stack: Supabase o Firebase (requieren más trabajo de modelado y auth).
- **Antes de implementar**, propón un plan corto: cómo queda el login, qué se sincroniza, qué pasa offline y cómo se resuelven conflictos, y espera mi OK.

---

## Criterios de aceptación

- [ ] La app solicita almacenamiento persistente y muestra en Ajustes si está concedido, con el espacio usado/disponible.
- [ ] Puedo exportar toda la base de datos a un archivo JSON fechado.
- [ ] Puedo restaurar desde ese JSON y recuperar rutinas, sesiones y PRs intactos, incluso en un dispositivo nuevo.
- [ ] La importación valida la versión y es atómica (nunca deja la base a medio importar).
- [ ] Puedo compartir el backup a Drive/correo desde la hoja de compartir del móvil.
- [ ] La app me recuerda hacer copia cuando llevo tiempo sin hacerla, sin resultar pesada.
- [ ] La UI explica con honestidad qué protege la persistencia y por qué el backup sigue siendo necesario.

Empieza por la **Fase 14.1**. Cuando termines la Fase 14, enséñamela y espera mi OK antes de plantear la Fase 15.
