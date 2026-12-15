# Matriz T2 · caja: Cobrar y «En espera» (parcial)

- **SHA del código bajo prueba:** el commit de esta rama que contiene este archivo (`feat/ux-t2-cashier-payer`). Producción: `d6478fb` (T1 desplegado y con humo en verde).
- **Alcance hecho:** AU-01 (tarjeta de producto: nombre completo sin partir palabras, precio abajo; sin tope de líneas tras la revisión de Codex), AU-02 (bandeja «Pagos e incidencias» en una fila con contador; se abre sola si algo requiere revisión), AU-03 (aviso de privacidad de voz después del menú), AU-04 («En espera»: concepto en una línea con elipsis y `title` completo), AU-05 (corregido tras la revisión previa de Codex: el aviso «sí se creó; no pidas otro pago» vivía en la barra de acción, oculta al abrir el cobro; ahora se muestra dentro del detalle, entre el importe y el QR, `#recoveredNotice`; prueba de comportamiento en `test/cashier.test.js`; `qrNotice` también quedó antes del QR). AU-06 y AU-16 ya tenían etiqueta (`aria-label` «Avisos con sonido», «Quitar un …»): sin cambio.
- **No tocado:** textos y estados de dinero, backend, API. **Cerrado en esta tanda:** el fixture ya enlaza un cobro creado con su página de pago (`test/visual-fixture.test.js`, `test-support/connected-flow.mjs`). **Sigue abierto:** prueba de titular en la caja con valores del servidor, barra fija e importes, teclado (T5).
- **Entorno:** emulador Pixel_9_Pro, fixture local. NO VERIFICADO: celular de Diego, producción, teclado (T5), lectores de pantalla, voz real.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | Pruebas (`sh ~/.claude/bin/verify`) | verde | 136 pruebas de Node y py-test en verde; `test/cashier.test.js` actualizado al nuevo contrato de la tarjeta | OK |
| 2 | Bandeja con incidencia | no se oculta | La bandeja se abre sola si hay cobros por revisar (`attention`); las pruebas de certeza (`cashier-certainty`) pasan | OK en pruebas; recorrido manual pendiente |
| 3 | Render 390 px (`visual-check.mjs`) | sin hallazgos nuevos | 2 previos (AU-12, pagador) | Sin nuevos |
| 4 | Captura Cobrar con cuenta armada | tarjetas apiladas, bandeja compacta | Verificado en emulador | OK |
| 5 | Creación recuperada tras tiempo agotado | el aviso visible junto al cobro abierto | Prueba: con `viewing` y `recovered`, `recoveredNotice` visible y barra sin aviso | OK en prueba; recorrido manual pendiente (fixture) |
| 5b | Estados de dinero | iguales | No se tocó su texto ni lógica; `money-copy` y pruebas de estados en verde | OK |
| 5c | Recorrido conectado (`connected-flow.mjs`, emulador): caja crea 4× Café → pagador → `/__pay` → caja | mismo titular y monto en ambas; estados pendiente y pagado | Caja: «$120.00», titular «Cafetería La Prueba»; pagador: «$120.00 MXN», mismo titular; pagado: «Ya cayó tu pago»; bandeja de la caja lista «Ver cobro #101 · 4× Café · $120.00 · Pagado». Capturas locales en `capturas/flow/` | OK en fixture; la entrega única y los estados vencido/tardío/duplicado/importe distinto quedan cubiertos por las pruebas de estados existentes, no por este recorrido |
| 6 | Zoom 200 % | sin hallazgos nuevos | `visual-check.mjs --zoom 2`: solo AU-09 y AU-12 previos (T3/T4) | Sin nuevos |
| 7 | `cdk diff` | solo código de la Lambda | Aún no corrido. En T1 apareció además un cambio de plantilla de Cognito (solo codificación de acentos) que ya quedó desplegado | Pendiente |

**Prueba manual de Diego (pendiente):** en Cobrar, con nombre largo («Torta de chilaquiles con queso Oaxaca»), comprobar que la tarjeta se lee y que «Pagos e incidencias» se abre sola ante un cobro por revisar.
**Reversa:** redesplegar `d6478fb`.
