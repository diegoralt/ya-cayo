# Matriz T3 · caja: Reportes y Productos

- **SHA del código bajo prueba:** el commit de la rama `feat/ux-t3-reports-products` que contiene este archivo. Producción al abrir la tanda: `bc6a806` (T2 desplegado, humo en verde).
- **Alcance:** AU-07 (la hora de actualización pasa junto al título «Hoy»; los dos avisos de vacío se juntan en un solo bloque), AU-08 (la ayuda de dictado queda plegada en «¿Cómo dictar?» con su aviso de privacidad intacto; el motivo del bloqueo («Hay una cuenta abierta…») pasa arriba de la sección, donde se ve al entrar; «Guardar» queda en el flujo normal: una barra fija tapaba campos con foco, ver fila 5b), AU-09 (en anchos ≤ 320 px CSS la fila de producto pone el nombre en su línea y deja precio y borrar debajo; «＋ Producto» ya no se parte a 200 %).
- **No tocado:** montos, estados y textos de dinero (totales, «Confirmado hoy (CoDi)», «sin verificar», incidencias), backend, API. No se hicieron las «3 tarjetas métricas» de AU-07: el resumen actual ya muestra cada método con su barra y mover esos textos cambia el contexto de dinero; queda aplazado.
- **Entorno:** emulador Pixel_9_Pro y fixture local. NO VERIFICADO: celular de Diego, producción, teclado (T5), lectores de pantalla.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | `sh ~/.claude/bin/verify` | verde | Node y py-test en verde; `test/cashier.test.js` ajustado a la hora junto al título | OK |
| 2 | Reporte: orden de los datos | «Confirmado hoy (CoDi)» sigue primero; mismos montos | `cashier-sale.test.js` (orden y valores) y `cashier-h2.test.js` (vacíos) en verde | OK |
| 3 | Render 390 px (`visual-check.mjs`) | sin hallazgos nuevos | Solo AU-12 (pagador, T4) | Sin nuevos |
| 4 | Zoom 200 % | AU-09 cerrado | Ya no aparecen el `input` de 23×48 ni «＋ Agregar producto» partido; queda solo AU-12 | OK |
| 5 | Estados de dinero | iguales | No se tocó su texto ni su lógica | OK |
| 5b | Revisión previa y del PR (P2×4): foco, hora tras error, nombres en inglés, teclado | foco no queda tapado; la hora no sobrevive a un error; selectores en inglés; Tab y Enter/Espacio comprobados | La barra fija de Guardar se **quitó**: con Tab real (CDP, 15 filas) dejaba campos tapados y `scroll-padding` no lo evitaba. Se agregó `scroll-padding-bottom` global para las pestañas fijas. Tab real, 80 paradas: 2 campos quedan junto a las pestañas fijas (antes 6); es anterior a T3 y se trata en T5. «¿Cómo dictar?»: Enter abre y Espacio cierra. «＋ Producto»: Enter y Espacio añaden una fila. La hora se borra cuando un error sustituye los datos (prueba de éxito seguido de error). Selectores renombrados a `voice-help` | OK, con el residuo de las pestañas fijas anotado para T5 |
| 6 | `cdk diff` | solo código de la Lambda | Pendiente | Pendiente |

**Prueba manual de Diego (pendiente):** en Productos, con varios productos, comprobar que «Guardar» queda a la vista, que con una cuenta abierta se ve el motivo junto al botón y que «¿Cómo dictar?» se abre; en Reportes, que la hora aparece junto a «Hoy».
**Reversa:** redesplegar `bc6a806`.
