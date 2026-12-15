# Plan: acomodo de «Pagos» y listas paginadas

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-15 por Diego (chat de Claude Code), con las decisiones por defecto de la síntesis
- **Revisado por:** Codex · `review-plan-codex.md` (hash 0de9bfb7f9ad) y `verification-p1-codex.md` (hash 15f21400922); los 3 hallazgos abiertos se corrigieron en esta versión sin tercera verificación (ver `synthesis.md`)
- **Presupuesto:** Codex ≤ 5% semanal · Claude ≤ 2M de peso, contados desde el intent

Archivos: `public/cashier.html`, `test/cashier-certainty.test.js`, `test/cashier-h2.test.js`, `test/t8-copy-motion.test.js`, `test/money-copy.test.js`, `test/cashier-sale.test.js`, `test/cashier-paging.test.js` (nuevo), `test-support/visual-fixture.mjs`, `test-support/connected-flow.mjs`, `test-support/visual-check.mjs`, `.claude/STATE.md`. Sin `backend/`, `infra/`, `pay.html`. Producción: PR a `main` + revisión de Codex; luego `cdk diff`, `cdk deploy` y humo con aprobación de Diego (solo cambia el código de la Lambda `Router`).

## Diseño
- **Datos:** `reviewItems()` = `orders` con `o.checking || paymentIssues(o).length > 0`. Contador = su largo.
- **Botón «Pagos» (A):** cuarto botón en `#tabs`, sin `aria-current`, `aria-haspopup="dialog"`, contador solo si > 0 («Pagos · 2»). Región `aria-live=polite` oculta que anuncia solo cuando el contador sube.
- **Hoja (C):** `<dialog id="paymentsSheet" aria-labelledby>` con `showModal()`: Escape, retención de foco y retorno al disparador nativos. Foco inicial en su título (`tabindex=-1`); Tab/Shift+Tab recorren filas y «Cerrar». Texto «Últimos cobros cargados; el historial por folio está en Reportes» y vacío «Sin pagos por revisar». «Ver cobro #N» cierra la hoja, llama `openOrder(id)` y mueve el foco a `#detalle` (ya tiene `tabindex=-1`). No se abre sola; abrir, cerrar o expandir no envía escrituras. Sin scroll interno de lista: la hoja pagina (bloques de 8; incidencias primero, luego «Consultando»; contador «8 de 12 por revisar» siempre visible y «Mostrar más» a un toque, nunca oculta en silencio). Solo a zoom ≥ 200 % la propia hoja modal puede desplazarse (reflujo, WCAG 1.4.10); se declara en el PR.
- **Se elimina** `#paymentInbox`; `paintPaymentInbox` pasa a pintar el botón y, si la hoja está abierta, su lista.
- **D:** sin cambio de código; el detalle ya muestra la franja de incidencia. Prueba por contexto.
- **Paginación (`paged`)**, bloque de 8 en todas las listas (recientes, hoja, menú, editor):
  - Estado por lista: `shownIds` (conjunto de IDs ya mostrados por «Mostrar más») que **sobrevive a los repintados**; no se reinicia al cambiar de pestaña. Un ID sale del conjunto solo cuando su fila ya no está cargada.
  - Visibles = primeras 8 filas ∪ `shownIds` ∪ excepciones `keep` (seleccionada, por revisar en recientes/menú/editor, con cantidad, editada, con foco). Una inserción al principio no oculta lo ya mostrado. «Mostrar más» agrega a `shownIds` las siguientes 8 aún ocultas, sin repetir. Contador «V de N cargados», con V = filas realmente visibles. En la hoja no hay `keep` por revisar: todas son candidatas y se paginan por prioridad.
  - Antes de reconstruir se guarda el `id` de la fila con foco y se vuelve a enfocar tras el repintado; el botón «Mostrar más» conserva el foco, o pasa a la primera fila nueva.
  - Nunca desmonta filas del editor y los controles de paginación quedan fuera de la colección que lee el guardado (`#filasCatalogo` solo contiene filas `.fp`; el botón vive en un contenedor hermano).

## Aceptación (explícita, con datos suficientes)
- **Fixture:** `visual-fixture.mjs` admite `?many=1` (24 cobros: 10 por revisar —las 4 incidencias, `checking` solo y `checking` combinado con cada una— y el resto pagados normales; 18 productos).
- **`test/cashier-paging.test.js` (nuevo, DOM simulado):** (a) `checking` solo y combinado con cada bandera cuentan y aparecen; pagados normales no; (b) con 10 por revisar, la hoja muestra 8, «Mostrar más» revela el 9.º y 10.º y su botón abre el folio exacto de cada uno; (c) expandir a 16, **insertar un cobro nuevo al principio**, cambiar el estado de otro y repintar: siguen visibles los mismos 16 IDs, foco y contador correctos; añadir cantidad y cambiar de pestaña y volver; (d) 18 productos: editar uno con otros ocultos, el PUT lleva los 18 con mismos IDs y precios salvo el editado; cantidades y total del menú intactos; cambio por dictado/foto sobre una fila fuera del primer bloque; (e) abrir/cerrar/expandir no emite POST/PUT.
- **`connected-flow` (Chrome real, `?many=1`):** hoja desde las tres pestañas; Escape y botón cierran y devuelven el foco a «Pagos»; «Ver cobro» lleva el foco al detalle; refresco con la hoja abierta y cerrada; sin apertura automática; borrador conservado.
- **`visual-check` / `visual-gate`:** añade la hoja abierta y expandida a 390 px y a zoom 200 %.
- Se actualizan las expectativas antiguas (`cashier-certainty.test.js:5, 580`, `connected-flow.mjs:53, 63`).
- **Frases intocables por contexto:** prueba por incidencia (monto distinto, tardío, duplicado, extra; pagado, entregado y registrado manual) sobre el detalle del cobro.

## Hitos
- [x] H1 Hoja «Pagos» (botón con contador, `<dialog>`, `reviewItems` con `checking`, fuera `#paymentInbox`) y su parte de `cashier-paging.test.js` (a, b, e) · valida: `node --test test/cashier-paging.test.js test/cashier-certainty.test.js test/cashier-h2.test.js test/t8-copy-motion.test.js`
- [x] H2 `paged` y recientes (c) · valida: `node --test test/cashier-paging.test.js test/cashier-h2.test.js`
- [x] H3 Menú y editor paginados sin desmontar (d) · valida: `node --test test/cashier-paging.test.js test/cashier-sale.test.js test/cashier.test.js`
- [x] H4 Aceptación: fixture `?many=1`, `connected-flow`, `visual-gate` (hoja abierta/expandida, 390 px y 200 %), frases intocables por contexto · valida: `sh ~/.claude/bin/verify && node test-support/connected-flow.mjs && node test-support/visual-check.mjs --out r.json && node test-support/visual-gate.mjs r.json`
- [ ] H5 Revisión previa (`pre-push-review.sh --effort high`), PR, `pr-close`; aprobación de Diego para merge, `cdk diff`, `cdk deploy` y humo · valida: `~/.claude/bin/pr-close --check <N>` da `ASK`

## Calendario (hoy 15-dic, CDMX)
H1 12:15 · H2–H3 13:15 · H4 13:45 · revisión previa 14:15 · **corte 14:30: candidato concreto (SHA) con H4 verde y revisión previa sin P0/P1; si no, no se despliega** · PR + revisión de Codex + checks + merge 15:00 (aprobación de Diego) · `cdk diff`, `cdk deploy`, humo 15:30; nada después de las 16:00 verificado. Reversa si falla el humo: redesplegar `26990ef` (estado actual de producción). `pr-close ASK` no es evidencia de despliegue.
- 2026-12-15: la hoja «Pagos» pagina de 5 en 5 (no de 8), con «Cerrar» y el contador en la cabecera y filas compactas, para caber en 390 × 844 con 10 filas sin scroll interno (hallazgo P2 de la revisión previa). Las demás listas siguen en bloques de 8.
- 2026-12-15 (tras la 3.ª revisión previa, con la aprobación de Diego de una 4.ª): la hoja «Pagos» deja de acumular filas y pasa a páginas explícitas de 5 con «Anterior»/«Siguiente» y el contador «6–10 de 20 por revisar» siempre visible; así conserva una altura fija con 20 por revisar. Las filas se contienen en el ancho (concepto con elipsis, monto y estado siempre visibles; envuelven en pantallas estrechas). Fixture `/__many`: 20 por revisar con conceptos largos.
- 2026-12-15 (PR #67, hallazgos P2 de Codex; 5.ª revisión previa aprobada por Diego): un producto quitado por voz queda visible aunque esté fuera del primer bloque; la hoja sigue al folio enfocado cuando un refresco lo cambia de página; monto y estado de la fila refluyen a 200 %; identificadores en inglés (`recentMore`, `paymentsBox`).
