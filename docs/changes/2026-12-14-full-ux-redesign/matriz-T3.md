# Matriz T3 · caja: Reportes y Productos

- **SHA del código bajo prueba:** el commit de la rama `feat/ux-t3-reports-products` que contiene este archivo. Producción al abrir la tanda: `bc6a806` (T2 desplegado, humo en verde).
- **Alcance:** AU-07 (la hora de actualización pasa junto al título «Hoy»; los dos avisos de vacío se juntan en un solo bloque), AU-08 (la ayuda de dictado queda plegada en «¿Cómo dictar?» con su aviso de privacidad intacto; «Guardar» y el motivo del bloqueo quedan fijos sobre la barra de pestañas), AU-09 (en anchos ≤ 320 px CSS la fila de producto pone el nombre en su línea y deja precio y borrar debajo; «＋ Producto» ya no se parte a 200 %).
- **No tocado:** montos, estados y textos de dinero (totales, «Confirmado hoy (CoDi)», «sin verificar», incidencias), backend, API. No se hicieron las «3 tarjetas métricas» de AU-07: el resumen actual ya muestra cada método con su barra y mover esos textos cambia el contexto de dinero; queda aplazado.
- **Entorno:** emulador Pixel_9_Pro y fixture local. NO VERIFICADO: celular de Diego, producción, teclado (T5), lectores de pantalla.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | `sh ~/.claude/bin/verify` | verde | Node y py-test en verde; `test/cashier.test.js` ajustado a la hora junto al título | OK |
| 2 | Reporte: orden de los datos | «Confirmado hoy (CoDi)» sigue primero; mismos montos | `cashier-sale.test.js` (orden y valores) y `cashier-h2.test.js` (vacíos) en verde | OK |
| 3 | Render 390 px (`visual-check.mjs`) | sin hallazgos nuevos | Solo AU-12 (pagador, T4) | Sin nuevos |
| 4 | Zoom 200 % | AU-09 cerrado | Ya no aparecen el `input` de 23×48 ni «＋ Agregar producto» partido; queda solo AU-12 | OK |
| 5 | Estados de dinero | iguales | No se tocó su texto ni su lógica | OK |
| 5b | Revisión previa de Codex (P2×2) | foco no queda bajo «Guardar»; la hora no sobrevive a un error | Se agregó `scroll-padding-bottom` mientras Productos está abierto: con 15 filas (51 controles) y `focus()` en el emulador, 0 quedan cubiertos por la barra. La hora se borra cuando un error sustituye los datos (prueba de éxito seguido de error en `cashier-sale.test.js`) | OK; Tab real con teclado físico queda en T5 |
| 6 | `cdk diff` | solo código de la Lambda | Pendiente | Pendiente |

**Prueba manual de Diego (pendiente):** en Productos, con varios productos, comprobar que «Guardar» queda a la vista, que con una cuenta abierta se ve el motivo junto al botón y que «¿Cómo dictar?» se abre; en Reportes, que la hora aparece junto a «Hoy».
**Reversa:** redesplegar `bc6a806`.
