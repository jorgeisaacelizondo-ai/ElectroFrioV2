---
name: correr-proyecto
description: >-
  Levanta el servidor local de desarrollo de ElectroFrío V2 en segundo plano
  con `npm start` (`npx serve -l 3000 .`) en el puerto 3000. Usar siempre que
  el usuario pida "corré el proyecto", "corre el proyecto", "levantá el
  proyecto", "iniciá el servidor", "arrancá la app" o equivalente.
---

# Correr el Proyecto (ElectroFrío V2)

Procedimiento estándar para levantar ElectroFrío V2 en local desde la raíz del proyecto (`package.json` define `"start": "npx serve -l 3000 ."`).

## Pasos

1. **Verificar si el puerto 3000 ya está escuchando** (PowerShell 5.1):
   ```powershell
   Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, OwningProcess
   ```
   - Si ya hay un proceso escuchando en el puerto `3000`, **no** levantar otro proceso duplicado ni matar el existente sin permiso: avisar al usuario que ya está activo en `http://localhost:3000` (indicando el PID por si desea reiniciarlo).

2. **Iniciar el servidor en segundo plano:**
   Desde la raíz del workspace, ejecutar `run_command` con `IsDaemon: true` y `WaitMsBeforeAsync: 3000`:
   ```powershell
   $env:npm_config_yes = 'true'; npm start
   ```
   - `npm_config_yes = 'true'` evita que `npx` quede colgado esperando confirmación interactiva si `serve` no está en caché.

3. **Confirmar que levantó correctamente:**
   - Revisar la salida inicial del proceso (debería indicar que sirve en `http://localhost:3000`).
   - Si aún no imprimió salida tras 3 segundos, comprobar una vez con `Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue` o revisar el estado del daemon con `manage_task`.
   - Si falla por puerto ocupado o error de Node/npm, informar el error exacto sin cerrar procesos ajenos sin confirmación.

4. **Responder al usuario:**
   Confirmar brevemente que el proyecto está corriendo en segundo plano y compartir el enlace `http://localhost:3000`.
