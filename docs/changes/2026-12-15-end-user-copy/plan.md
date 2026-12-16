# Plan

Solo copia y monto **mostrado**. No se toca `charge_mode`, el monto cobrado, `backend/store.py` ni el plugin.
Tope: desplegado antes de las 21:00; si no, se graba con los textos actuales y se rotula en el video.

## public/cashier.html (líneas aproximadas)
- :899 botón: siempre «Cobrar {total de lista} con CoDi» (quitar «Probar QR · $0.01»).
- :276 `listaNota`, :1220 `manualNota`, :1294 `testNote`, :1760 prompt de voz: quitar el aviso de prueba.
- :229 y :1235 rótulo «Con IA (respaldo por reglas)» / «Por reglas, sin IA» y el `notice` del servidor
  (`backend/agent.py:323` «IA: OpenRouter · modelo»): quitar de la vista.
- :231, :236, :256, :259 avisos de privacidad: se reescriben en lenguaje llano, sin proveedor ni
  modelo. **No se borran.**
- Montos en pantalla y voz: QR (:845 `amount_cents`), `creationAnnouncement`, anuncio de pagado,
  recientes y reportes (:1148) muestran `list_cents`.
- «No verificado» de efectivo/transferencia: no se toca.

## public/pay.html
- Mostrar el total de lista (confirmar que la vista pública lo expone).

## Docs
- `docs/entrega/instrucciones.md`: el botón muestra el total real; en esta instancia el QR cobra $0.01.
- Video: rótulo «cobro de prueba de $0.01» en la toma del QR y pago.

## Pruebas
Actualizar `test/cashier-h2.test.js:21-24`, `test/cashier.test.js:32`, `test/money-copy.test.js:17`
(y `backend/tests/test_agent.py` si cambia `agent.py`). `node --test && sh scripts/py-test.sh`.

## Entrega
Revisión previa de Codex → PR → merge con aprobación → `cdk diff` / `cdk deploy` con aprobación →
`sh scripts/py-test.sh --smoke https://pey.drkingsia.com`. Reversa: redesplegar el commit anterior.

- 2026-12-15: Diego pidió además quitar el botón «Agregar» de Cobrar; el texto escrito se envía con Enter.
