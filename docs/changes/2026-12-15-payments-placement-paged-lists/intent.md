# Acomodo de «Pagos» y listas paginadas en la caja

- **Pidió:** Diego · 2026-12-15 · chat (sesión de Claude Code)
- **Por qué es mediano:** toca cómo se ven los pagos que obligan a no entregar o a devolver a mano (dinero); el riesgo manda sobre el tamaño.

## Lo que se pidió
> «debemos buscar un mejor acomodo del componente "Pagos e incidencias" y tambien debemos evitar scroll infinitos para la lista de productos y transacciones.»

> «Sobre "Pagos por revisar", no puede quitar el foco cuando alguien quiere cobrar? Que otras opciones tenemos evitando darle mayor prioridad?»

> «Va con A + C + D» (A: contador en la pestaña; C: hoja inferior que se abre al tocarlo; D: franja solo en el cobro afectado).

## Qué cuenta como terminado
- Con la venta vacía o en curso, ninguna franja de pagos empuja el campo de comando ni la barra de cobro; el cajero ve lo mismo con y sin pagos normales en la lista.
- Un pago por revisar nunca queda a más de un toque desde cualquier pestaña: la pestaña de pagos muestra un contador, y un toque abre la hoja con la lista.
- El cobro afectado por un problema de dinero (duplicado, extra, tardío, monto distinto) muestra su franja en su propio detalle; en otro lugar no aparece.
- Las ventas pagadas normales viven en la lista de recientes, no en la hoja de pagos por revisar.
- Las listas de productos y de transacciones no usan scroll interno ni infinito: páginas de 8–10 filas con «Mostrar más» y un contador («10 de 34»); el foco queda en el botón o pasa a la primera fila nueva.
- Ningún texto de dinero cambia de significado; las frases intocables siguen.
- `verification:` en verde, recorrido `connected-flow` y visual-gate sin hallazgos nuevos; deploy verificado antes de las 16:00 del 15-dic.

## Modelo de amenaza
- Sin adversario: caja interna de un solo titular. Fallo grave (P1): un pago por revisar que deja de verse o de abrirse (el cajero entrega o vuelve a cobrar sin saberlo), o que «Mostrar más» oculte filas sin avisar, o que un cobro de dinero se cree o cambie por la nueva interfaz. Lo demás (estilo, animación, orden fino) es P2.

## Fuera de alcance
- `backend/`, Cognito, `infra/` y los correos; el pagador (`pay.html`).
- «Hablar» sigue en la barra inferior.
- Buscador de productos (solo si sobra tiempo; no bloquea).
- Cambiar qué cuenta como «por revisar» (`paymentIssues`) ni los estados de cobro.
