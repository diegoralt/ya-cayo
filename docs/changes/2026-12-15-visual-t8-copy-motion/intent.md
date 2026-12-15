# T8 · textos, acomodo del comando y movimiento sobre la dirección visual B

- **Pidió:** Diego · 2026-12-15 · chat (lienzo de opciones T8)
- **Por qué es mediano:** producción (un `cdk deploy`) y textos de dinero; tope duro: deploy verificado antes de las 16:00 del 15-dic

## Lo que se pidió
> Combinación elegida: Textos A+B, Acomodo D, Movimiento A+C («la recomendada»). Sí, subir el comando: con la venta vacía, campo de texto y «🎙 Hablar» grande primero.
(Respuesta de Diego a las preguntas de la sesión, 2026-12-15; Acomodo A, teclado numérico arriba, queda descartado.)

## Qué cuenta como terminado
- Textos A (verbo primero, sin jerga) y B (errores y vacíos con causa + qué hacer) aplicados en caja y pagador, sin cambiar el significado de los textos de dinero (`money-copy.test.js` en verde).
- Acomodo D: recibo del pagador como pantalla de estado (icono grande, importe, una acción).
- Con la venta vacía, campo de texto y «🎙 Hablar» grande aparecen primero; los tiles de pago no pesan más que el comando.
- Movimiento A+C: respuesta al toque y fundido de estados; skeletons en vez de «Cargando…»; nada de animación con `prefers-reduced-motion`.
- Sin cambios en `backend/`, API ni lógica de pago.

## Modelo de amenaza
- Repo propio, sin adversario. P1 = un texto de dinero que cambie de significado, un estado «pagado» mostrado sin confirmación del servidor, o un flujo de cobro/voz roto. Lo demás es P2.

## Fuera de alcance
- Acomodo A/B/C, Movimiento B y D, Textos C, Manrope real, cambios de Cognito, `backend/`.
