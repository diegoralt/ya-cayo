# Matriz T5 · acceso y textos

- **SHA del código bajo prueba:** el commit de la rama `feat/ux-t5-access-copy` que contiene este archivo. Producción al abrir la tanda: `45f64c2` (T4 desplegado, humo en verde).
- **Alcance hecho:**
  - **OB-01 (acceso):** una sola acción principal («Entrar con correo y contraseña»); «Usar otra cuenta» queda como acción secundaria discreta (subrayada, sin relleno; sigue funcionando: cierra la sesión) y se añade una línea de contexto («Entra con la cuenta de tu negocio…»).
  - **AU-15 / OB-07:** el `confirm()` nativo al registrar efectivo o transferencia pasa a una hoja propia (`<dialog>` nativo): «Cancelar» recibe el foco, Esc cancela, el foco queda atrapado en la hoja y vuelve al cerrar. El texto es el mismo («¿Registrar $30.00 en efectivo? El QR deja de valer.»). Como la hoja no congela la página, al confirmar se revisa de nuevo que el cobro siga «Esperando» y sin acción en curso; si ya cambió (por ejemplo, se pagó mientras estaba abierta), no se envía nada y la pantalla muestra su estado nuevo. Donde falta `<dialog>` se usa `confirm()`.
  - **AU-13:** `touch-action: manipulation` en ambas páginas, `translate="no"` en «Ya Cayó» (caja) y en el titular (pagador), `width`/`height` en el QR de ambas páginas, y «…» en los dos marcadores.
  - **OB-05 (parcial):** los avisos de IA dicen «Un servicio de IA (OpenRouter) recibe…» en lugar de nombrar solo al proveedor; el significado y lo obligatorio se conservan.
- **Aplazado (declarado):** OB-09 (estados de carga y transiciones), OB-02 (tema de la pantalla alojada de Cognito: infraestructura, fuera del alcance del intent y exige aprobación de Diego), «3 tarjetas métricas» de AU-07, prueba de titular en la caja con valores del servidor (P2-3), actualizar la bandeja al resolver una incidencia, y la pasada de microcopy completa (OB-05): solo se tocaron los avisos de IA.
- **No tocado:** textos y estados de dinero, backend, API, Cognito.
- **Entorno:** emulador Pixel_9_Pro y fixture local. NO VERIFICADO: celular de Diego, producción, Cognito real (la pantalla de acceso se fuerza visible en el fixture), lectores de pantalla.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | `sh ~/.claude/bin/verify` | verde | Node y py-test en verde; prueba nueva en `cashier-certainty.test.js` | OK |
| 2 | Hoja de confirmación (prueba) | cancelar no envía; confirmar envía una vez | Cancelar: 0 peticiones a `/manual`; «Registrar»: 1, con `{ method: 'cash' }` | OK |
| 3 | Hoja de confirmación (emulador, teclado real por CDP) | foco en «Cancelar»; Tab llega a «Registrar»; Esc cierra | Abre con el texto esperado, foco en «Cancelar», botones de 44 px, ancho 352 px; Tab → «Registrar»; Esc cierra la hoja y no envía nada | OK |
| 4 | Pantalla de acceso (forzada visible en el fixture, 390 px) | botones ≥ 44 px, contraste ≥ 4.5:1, sin desborde | «Entrar» 44 px y 10.07:1; «Usar otra cuenta» 44 px y 15.17:1; sin desborde | OK |
| 5 | Render 390 px y 200 % (`visual-check.mjs`, no abre la hoja) y hoja abierta a 360/390/430 px al 100 % y al 200 % (CDP, medición propia) | sin hallazgos; sin recortes | `visual-check`: 0 hallazgos. Hoja abierta: sin desborde interno y «Registrar» dentro de la hoja en los seis casos; al 200 % los botones se apilan (el diálogo mide 166, 179 y 198 px) y mantienen 44 px de alto. Antes del arreglo, «Registrar» sobresalía unos 33 px (hallazgo de la revisión previa de Codex) | OK |
| 5b | Cobro que cambia con la hoja abierta | «Registrar» no envía nada | Pruebas nuevas: si el cobro pasa a pagado o desaparece mientras la hoja está abierta, 0 peticiones a `/manual`. Comprobado quitando la guardia: la prueba de «pagado» falla | OK |
| 6 | Recorrido básico y estados de dinero | iguales | No se tocó su texto ni su lógica (salvo la hoja de confirmación de efectivo/transferencia, con el mismo texto); `money-copy` y las pruebas de estados en verde. Recorrido conectado caja → pagador: ver `matriz-T4.md` fila 5, sin cambios en esos pasos | OK |
| 7 | `cdk diff` | solo código de la Lambda; cualquier otra diferencia (incluida la de plantillas de Cognito) detiene el despliegue y se consulta a Diego, sin darla por esperada | Pendiente | Pendiente |

**Prueba manual de Diego (pendiente):** en un cobro pendiente, tocar «Efectivo»: debe salir la hoja propia (no el aviso del navegador); Cancelar no registra nada. Cerrar sesión y revisar la pantalla de acceso.
**Reversa:** redesplegar `45f64c2`.
