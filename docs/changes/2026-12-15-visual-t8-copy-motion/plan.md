# Plan: T8 · UX writing en toda la app, comando primero, recibo D y movimiento

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-15 por Diego (plan mode; ampliaciones del mismo día: ⓘ para lo informativo y barrido de textos en toda la app, en chat)
- **Revisado por:** Codex · review-plan-codex.md · hash revisado 183d0ee6056c57fd3bafa2b4542c72700017897e (0 P0/P1, 4 P2 incorporados en Hitos). El barrido de textos y el ⓘ se añadieron después: no tienen revisión de plan; los cubre la revisión previa al push (alto riesgo, `--effort high`) sobre el diff y `guia-de-textos.md`.
- **Presupuesto:** Codex ≤ 10% semanal · Claude ≤ 3M de peso, contados desde el intent

## Context
Diego eligió (15-dic) la combinación recomendada del lienzo T8 y aceptó subir el comando. Solo `public/*.html` + tests + docs; sin `backend/`, API, Cognito ni lógica de pago. `intent.md` ya está en `docs/changes/2026-12-15-visual-t8-copy-motion/`. Deploy verificado antes de las 16:00.

## Archivos
- `public/cashier.html`: tabla `ESTADO` (~l.556), `RED` (l.845), `#vacio` (l.272), «Pagó de otra forma» (l.210), `#action-bar` + regla R04 (l.146, 276-282), CSS de movimiento.
- `public/pay.html`: tabla `STATES` (~l.95-110), «Cargando…» inicial (l.62), `.sello`/`.ticket` (recibo D), CSS de movimiento.
- Tests: `test/money-copy.test.js` (se queda igual: es la red), nuevos casos en `test/cashier-payment-states.test.js` / `test/pay.test.js` / `test/design-tokens.test.js` solo donde cambie un texto fijado.
- Docs: carpeta del cambio (`plan.md`), sin commit solo de estado; `.claude/STATE.md` en el mismo PR.

## Cambios
0. **Barrido UX writing en toda la app** (pedido de Diego, 15-dic): `guia-de-textos.md` (voz, glosario, intocable) aplicada a ~240 textos de caja, pagador, voz y correos; el PR lleva tabla antes/después. Hallazgos ya vistos: botón «Guardar» vs avisos «Guardar productos»; «catálogo/productos», «monto/importe», «incidencias» sin glosario; la misma frase de estado repetida en título y subtítulo; «Hay un pago que requiere revisión» idéntico para Pagado y Entregado.
1. **Textos A** (verbo primero, sin jerga): quitar emojis ⏳/⚠ de títulos, «Pagó de otra forma» → «Registrar pago en caja», subtítulos «Cuando el banco confirme, aparecerá aquí. Una captura no cuenta como pago.» (conserva «captura de pantalla no cuenta como pago» tal cual para `money-copy`: se mantiene la frase completa «Una captura de pantalla no cuenta como pago»).
2. **Textos B**: errores/vacíos con causa + qué hacer (`RED`, «Sin ventas»/`#vacio` con CTA «Hacer el primer cobro» que lleva a la pestaña Cobrar). No se toca ningún «no entregues», «no pidas otro pago», «no vuelvas a pagar», «devolución: registro manual».
3. **Acomodo D** (pagador): `.ticket` con estado pagado como pantalla de estado: icono ✓ grande en círculo `--okbg`, «Ya cayó tu pago», importe grande, titular + «confirmado por el servidor», una acción («Listo» solo si ya existe un destino seguro; si no, sin botón nuevo). «Pagado» sigue saliendo solo del estado del servidor.
4. **Comando primero** (caja): con cuenta vacía, `#mic` «🎙 Hablar» grande (primario, ancho completo) y el campo `#agtxt` arriba de los tiles; los tiles de pago siguen con el mismo peso entre sí (OB-06). Con líneas en la cuenta, se conserva R04 (Cobrar manda, Hablar secundario). Sin cambiar ids ni handlers.
5. **Movimiento A+C**: `:active` + fundido 150–200 ms al cambiar `.estado`; skeleton (barras que laten) en lugar de «Cargando…» del pagador y de «Cargando QR…»; todo bajo `@media (prefers-reduced-motion:reduce){animation:none;transition:none}`. Sin tocar el contador de 360 s.

6. **Informativo detrás de ⓘ** (pedido de Diego, 15-dic): componente nativo `<details class="info"><summary aria-label="Más información">ⓘ</summary><p>…</p></details>` (44 px, sin JS, mismo CSS en caja y pagador, reduced-motion respetado).
   - **Pasa a ⓘ:** avisos de IA/voz/foto (`aiNotice`, `micNotice`, `fotoAviso`; decisión de Diego: ⓘ junto al control; el texto no cambia de significado ni se borra), «¿Cómo dictar?» (`ayudaVoz`), «Nada cambia hasta guardar…» (junto a «Guardar»), 2.ª frase de `#ayuda` del pagador («Si este es el único celular…»), login «Entra con la cuenta…» se acorta.
   - **Se queda visible:** todo lo que protege dinero («captura no cuenta», «no entregues», «no pidas otro pago», «no vuelvas a pagar», «devolución: registro manual»), rótulos de lo simulado («Por reglas, sin IA», «Total de la cuenta (ilustrativo)», `listaNota` de modo de prueba, «no verificado» de efectivo/transferencia) y estados/errores (B).
   - Riesgo declarado por Diego: el aviso solo se lee si se toca; el ⓘ va pegado al control que envía datos.

## Hitos
- [x] H1 Barrido UX writing (guía) + Textos A+B en caja, pagador, voz y correos; significado de dinero intacto · valida: `node --test test/money-copy.test.js test/cashier-payment-states.test.js test/pay.test.js test/language.test.js test/voice.test.js` y `sh scripts/py-test.sh`
- [x] H2 Comando primero con cuenta vacía · valida: `node --test test/cashier*.test.js test/payment-methods.test.js test/voice.test.js` + caso nuevo de navegador (P2-2): cuenta vacía → primera línea → vacía; posición, tamaño ≥44 px, foco y Hablar/Detener usables; un solo cobro
- [x] H3 Recibo D en el pagador · valida: `node --test test/pay.test.js test/design-tokens.test.js test/money-copy.test.js`
- [x] H4 Movimiento A+C · valida: pruebas de estilo efectivo con movimiento normal y reducido, incluido `button:active`; el fundido se dispara al cambiar de estado y no se reinicia en repintados periódicos (P2-3)
- [x] H4b ⓘ y reubicación de textos informativos · valida: `node --test` + casos de navegador (P2-1): con los ⓘ cerrados siguen visibles los avisos de dinero y de simulación en espera, incidencias y fallo de consulta; `#ayuda` con QR válido, roto y estado pagado (el «no vuelvas a pagar» del error sigue visible); el aviso de navegador sin dictado (`micNotice`, l.1688) es un estado y no pasa a ⓘ
- [x] H5 Render: corridas separadas 390 px, escritorio y `--zoom 2`, un informe y un gate por corrida; abrir y cerrar los ⓘ; se LEEN los hallazgos y capturas locales (P2-4) · valida: `node test-support/visual-check.mjs --out r.json && node test-support/visual-gate.mjs r.json` (por corrida) y `node test-support/connected-flow.mjs`
- [x] H6 Verificación completa y `git diff --exit-code origin/main -- backend/` · valida: `node --test && sh scripts/py-test.sh`

## Compuerta
Revisión del plan (Codex) → implementar → `pre-push-review.sh --change docs/changes/2026-12-15-visual-t8-copy-motion --effort high` → `secrets-sweep` (lo corre Diego) → PR en español → `pr-close` (merge con aprobación de Diego) → `cdk diff` a Diego → `cdk deploy` con su aprobación → `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`. Reversa: redesplegar `3671080`. Sin deploy después de las 18:00; verificado antes de las 16:00.

## Verificación de «terminado»
Criterios del `intent.md` por hito; `money-copy.test.js` en verde; sin cambios en `backend/`; captura local de caja vacía y de recibo pagado leídas a mano. NO VERIFICADO hasta que Diego pruebe en celular: voz real y recibo con pago real.
- 2026-12-15: H1 aplicado a estados, errores de red, vacíos, «Guardar productos», glosario (producto/monto/pagos por revisar) y emojis de título en caja y pagador; `voice.js` y correos quedan sin cambio (los marcadores de correo los fijan tests de T7; los mensajes de voz ya cumplen la guía). Tests nuevos: `test/t8-copy-motion.test.js`; `connected-flow.mjs` exige avisos de dinero visibles con ⓘ cerrados y «Hablar» grande con la cuenta vacía.
- 2026-12-15: revisión previa (Codex, 0 P0/P1, 3 P2): «Hablar» queda fijo también a ≤340 px con la venta vacía; skeleton también en la espera lenta del pagador; botón «Hacer el primer cobro» en el vacío de Reportes (solo cambia a Cobrar). «Cargando QR…» de la caja se conserva como texto del botón (anuncia la acción en curso); «Hablar» sigue en la barra inferior fija, siempre visible, no junto al campo: decisión de diseño pendiente de Diego.
