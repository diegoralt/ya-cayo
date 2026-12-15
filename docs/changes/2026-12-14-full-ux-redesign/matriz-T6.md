# Matriz T6 · mismo peso para los tres métodos de pago (OB-06)

- **SHA del código bajo prueba:** el commit de la rama `feat/ux-t6-payment-methods` que contiene este archivo. Producción al abrir la tanda: `c89bbb1` (T5).
- **Pedido (OB-06, Diego):** «El botón de Cobrar con CoDi tiene más relevancia que los otros métodos de pago, debería tener la misma prioridad».
- **Cambio:** «Cobrar con CoDi», «Efectivo» y «Transferencia» van juntos en la barra fija (`#payMethods`), con el mismo estilo (sin botón de acento), la misma altura y el mismo ancho. El aviso «Efectivo y transferencia quedan registrados como no verificados.» se mudó con ellos, bajo los tres botones. Los `id` y los textos no cambian; la barra y los tres botones aparecen solo con una cuenta armada (antes «Efectivo» y «Transferencia» estaban siempre en la página, deshabilitados sin cuenta). «Hablar» queda en su propia fila encima. Ajustes de espacio: el margen inferior de la página y de `scroll-padding` crecen con la barra; con anchos ≤ 340 px CSS (texto al 200 %) la barra deja de ser fija y fluye con la página, para no cubrir media pantalla.
- **No tocado:** montos, estados y textos de dinero, la lógica de cobro, backend, API, Cognito. «Otro monto» conserva su botón «Cobrar con CoDi».
- **Entorno:** emulador Pixel_9_Pro (ancho 426 px CSS) y fixture local. NO VERIFICADO: celular de Diego, producción, lectores de pantalla.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | `sh ~/.claude/bin/verify` | verde | Node (142 pruebas con la nueva) y py-test en verde | OK |
| 2 | `test/payment-methods.test.js` | los tres en un grupo, sin clase de acento, con el aviso de «no verificados» | Pasa | OK |
| 3 | Peso visual (emulador) | tres botones iguales | 129×57 px cada uno, mismo borde y fondo; la barra mide 153 px (antes ~70) | OK |
| 4 | Teclado (Tab por CDP) | cada botón alcanzable, con anillo y sin tapar | `Hablar` → CoDi → Efectivo → Transferencia → pestañas; los tres con anillo y `elementFromPoint` los alcanza | OK |
| 5 | Render 426 px y 200 % (`visual-check.mjs`) | sin desbordes ni objetivos < 44 px | Sin desbordes ni objetivos pequeños. Quedan avisos de «wrap» que son deliberados: la etiqueta «Cobrar $60.00 con CoDi» ocupa dos líneas en una columna de 129 px, y «Efectivo»/«Transferencia» se estiran a la misma altura para pesar igual. Al 200 %: 2 avisos de «wrap» de CoDi | OK con esa declaración |
| 6 | Recorrido conectado (`connected-flow.mjs`) | mismo titular y monto, pendiente y luego pagado | Igual que en `matriz-T4.md`: «$120.00», «Cafetería La Prueba», «Ya cayó tu pago» | OK en fixture |
| 7 | Estados de dinero y doble toque | iguales | No se tocó su texto ni lógica; `cashier-sale`, `cashier-certainty` y `money-copy` en verde | OK |
| 8 | `cdk diff` | solo código de la Lambda; el diff de plantillas de Cognito es ruido recurrente aprobado por Diego en T2–T5 | Desplegado; humo en verde | OK |

**Prueba manual de Diego (pendiente):** con una cuenta armada, comprobar que los tres botones se ven iguales y que «Efectivo» y «Transferencia» siguen abriendo la hoja de confirmación solo si hay un QR vivo.
**Reversa:** redesplegar `c89bbb1`.
