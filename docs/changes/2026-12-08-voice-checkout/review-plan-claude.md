# Revisión fase 2 · §7
Implementó: Codex · Revisó: Claude
Modelo: claude-opus-5-5 · Esfuerzo: high
Fecha: 2026-12-09
Hash revisado: 4506ff767a491060b2802e6e9b95d64d05609906
esfuerzo: high · P0/P1/P2: 0/4/11

## Veredicto
§7 y H3 son viables. La parte de dinero que ya está hecha (`/api/day`, H2c) es coherente. H3 no se puede implementar tal como está escrito por cuatro motivos: la cuenta por voz *reemplaza* la cuenta en vez de sumar a ella; «quita…» puede acabar sumando; la gramática de precios del catálogo por voz no está definida; y H3 obliga a tocar dos pruebas que el plan declara fijas. Hay que anexar esas definiciones a `plan.md` antes de H3.

**Qué suma `/api/day` (comprobado en `backend/core.py:500-530` y `public/cashier.html:340-363`):**
- **CoDi:** pagos `valid`, contados por fecha de pago. Suma el cobrado (`cents`) y el total de lista (`listCents`).
- **Efectivo y transferencia:** cada `RECORD` cuenta por su fecha de registro, por el total de lista.
- **Excepciones** (`extra`, `duplicate`, `late`, `invalid`): se listan y nunca suman.
- **«Total de hoy»:** `codi.listCents + cash + transfer`.
- **Más vendidos:** solo cuenta unidades, nunca dinero.
- No encontré doble conteo. `collect_by_hand` y `classify_paid` impiden que una orden sea `valid` y `RECORD` a la vez (`core.py:311-313`, `:489`). Un duplicado no suma unidades; lo fija `test_sales.py`.

## Bloqueantes

1. **P1 · «Dictar agrega a la cuenta abierta» choca con el código y con una prueba fijada.**
   - **Escenario:** el cajero toca «Café» en el menú, luego dicta o escribe «un pan» y pulsa «Agregar». `proposeText` hace `qty = Object.fromEntries(p.lines…)` y la cuenta queda solo con el pan (`public/cashier.html:460`). Esto ya pasa hoy con el botón rotulado «Agregar» (`cashier.html:134`): se cobra de menos, aunque se ve en pantalla.
   - **Riesgo de la versión ingenua:** si se fusiona reutilizando `blocked = p.incomplete; doubts = p.doubts`, una propuesta limpia *desbloquea* una cuenta que estaba bloqueada por dudas o por «Cambiaste la propuesta» (`cashier.html:397`).
   - **Prueba:** `test/cashier.test.js:10` fija literalmente `/blocked = p\.incomplete/`.
   - **Arreglo:** una función `mergeLines` que haga `qty[id] = min(qty[id] + n, 20)` y `blocked = blocked || p.incomplete`, que acumule las dudas y que no borre `edited`. Actualizar `cashier.test.js:10` a la nueva expresión, conservando la decisión: las dudas bloquean «Cobrar». Agregar una prueba: cuenta bloqueada + propuesta limpia → sigue bloqueada.

2. **P1 · «Quita…» puede convertirse en «agrega».**
   - **Escenario:** el plan dice que «quita …» resta y que «lo demás se propone con `/api/agent`» (plan §4). Si el navegador no reconoce el verbo («quítale un café», «ya no quiere el jugo», «sin pan», «menos un café»), el texto va a `/api/agent`.
   - Por reglas sí marca duda: `propose_by_rules('quita un café')` → café ×1, `incomplete`, «no reconocí: quita» (lo comprobé).
   - Con IA, el prompt `backend/agent.py:25` no conoce la resta, así que lo esperable es `café ×1` sin duda. En ese caso se **suma** a la cuenta, y solo el total hablado lo delata, en un ambiente ruidoso.
   - **Arreglo:**
     - En `voice.js`, una lista cerrada de verbos de resta (`quita|quitale|quítale|sin|menos|ya no|elimina|borra`). Lo que venga después del verbo va a `/api/agent` y la caja **resta** las líneas que vuelvan; si un producto no está en la cuenta o queda en menos de 0, no cambia nada y lo dice.
     - En el servidor, `agent.propose`: si el texto contiene alguno de esos verbos, forzar `incomplete` con la duda «¿quitar o agregar?», sea por IA o por reglas.
     - Esto mantiene la decisión de `cashier.test.js:9` («no rules engine left in the browser»): el navegador no empareja nombres de productos para la cuenta.
     - Prueba en `test_agent.py` y en `voice.test.js`.

3. **P1 · La voz del catálogo no define precios dictados ni dónde se cortan las órdenes.**
   - **Escenario:** «agrega té a treinta y cinco». Si se corta por «y», como hace el servidor (`backend/catalog.py:28`), el resultado es té a $30 más una duda por «cinco». Lo comprobé con `propose_by_rules`. Un precio verosímil pero equivocado entra al borrador, y en el mismo comando otras órdenes sí se aplican.
   - Hoy `voice.js` no tiene números en palabras, y `NUM` del servidor solo llega a 20 (`catalog.py:22`).
   - El dictado de Android casi nunca pone comas: «sube el café a 28 agrega té a 20 quita el jugo» llega en una sola frase.
   - Faltan definir: «28 50» (¿$28.50 o $2850?), «28 con 50», «$28.50», «1,000» y nombres con cifras («Coca 600 a 25»).
   - **El plan no dice** si «producto ambiguo o desconocido: no cambia nada» aplica a la orden suelta o a todo el comando.
   - **Arreglo:** anexar la gramática a §7:
     - Cortar por verbo (`sube|baja|cambia|pon|agrega|añade|quita|borra`), no por coma ni por «y».
     - El precio es **el último** número tras « a ». Se aceptan cifras con «.» decimal, o palabras de 1 a 1000 con «y» interno, más «con N centavos». Si sobra cualquier palabra, esa orden no se aplica.
     - Fuera de 0.01–1000: se rechaza.
     - El comando es **atómico**: si una orden falla, no cambia nada y se nombra la que falló.
     - `voice.js` escribe el precio canónico («28.50»), nunca la transcripción.

   **Ambigüedad, en el mismo anexo:**
   - Se empareja contra las **filas del borrador** (que con H4 incluyen filas de foto con precio vacío), no contra el catálogo guardado.
   - Solo vale el nombre exacto sin acentos, o su plural `s/es`; nunca subcadena. Así «el café» es «Café» y no «Café frío»; «el frío» es desconocido.
   - «Agrega X» cuando X ya existe: rechazo, no cambio de precio.
   - **Pruebas en `test/voice.test.js`:** «treinta y cinco», «28 50», sin comas, «café» contra «Café frío», orden fallida que deja todo igual, «1,000», nombre con cifras.

4. **P1 · El plan da por fijas dos pruebas que H3 tiene que cambiar.**
   - **`test/voice.test.js:53-65`** corta el bloque entre `let recog = null` y `if (SR && ` y lo ejecuta en un `vm` que solo define `$`, `parseIntent`, `spokenTotal`, `SR`, `speechSynthesis`, `proposeText`, `listCents`, `create`, `ver`, `blocked` y `chargeMode`. El ciclo «¿algo más o cómo paga?» con suma y resta necesita nombres nuevos (`mergeLines`, resta, un paso nuevo de `parseIntent`). Dentro del bloque darían `ReferenceError`; fuera del bloque, la prueba deja de cubrir el flujo.
   - **`test/cashier-sale.test.js:10-12`** ejecuta toda la página con un DOM falso mínimo (sin `classList`, `focus`, `querySelector`…). Cualquier llamada nueva de ese tipo al arrancar la rompe.
   - **Arreglo:** decir en §7 que esas pruebas *se extienden* sin perder las aserciones actuales:
     - Agregar los nombres nuevos como stubs del `vm`.
     - Agregar casos: agregar, quitar, «¿algo más?» → otra orden → total nuevo, y confirmación inválida tras un cambio (`ver !== v0`).
     - Mantener sin cambio las listas exactas de `said` (`voice.test.js:80`) y la regla de tarjeta (`:87-90`).

## Debería

- **P2 · «Confirmado por el servidor» muestra el total de lista en modo de prueba** (`public/cashier.html:347`). El servidor solo confirmó $0.01 por venta, así que la frase afirma como verificado un monto que no se cobró (REVIEW.md, «Declaraciones públicas»). **Arreglo:** en prueba, decir «CoDi: N cobros confirmados (cobró $0.0N) · total de lista $X».
- **P2 · Las órdenes de la tienda WooCommerce entran en «Total de hoy»** sin rótulo (`backend/core.py:511-518`; su monto es real aunque la caja esté en prueba, `store.py:8`). **Arreglo:** que Diego decida si se incluyen. Si sí, rotularlas «tienda»; si no, filtrar `attempt` que empiece con `wc-`.
- **P2 · «Más vendidos» nombra con el catálogo actual** (`cashier.html:356`). Si se renombra una fila en el editor, el id se conserva y el historial del día cambia de nombre («Jugo» → «Torta»). **Arreglo:** guardar `name` en `lines` al crear la venta, o aceptarlo y decirlo en `plan.md`.
- **P2 · Cambiar de pestaña tira el borrador**: `setTab('productos')` → `editCatalog()` reconstruye las filas (`cashier.html:204`, `:442`). Un borrador llenado por voz (o por foto en H4) se pierde sin aviso. **Arreglo:** reconstruir solo si no hay cambios pendientes, o avisar antes.
- **P2 · El mismo micrófono en dos pestañas**: `setTab` no detiene `voiceFlow` (`cashier.html:201-205`, `:536`). Un flujo de cobro sigue escuchando en Productos, y «sube el café a 28» iría a `/api/agent` como pedido. **Arreglo:** `setTab` cancela el flujo (`cancelled = true`), y el modo lo decide la pestaña activa.
- **P2 · «¿Algo más o cómo paga?» invita a responder «no»**, y con `NO` en cualquier paso que no sea `order` el flujo se cancela (`public/voice.js:4`, `:12`). «No, es todo» o «nada más» cancelan; «ya no quiere el pan» también. **Arreglo:** un paso `next` en `parseIntent`: «no / nada más / es todo» → preguntar el método; verbo de resta → resta; método → método; lo demás → pedido. Con prueba.
- **P2 · «Guardar» lee «1,000» como $1.00**: `replace(',', '.')` (`cashier.html:446`). **Arreglo:** si hay coma con 3 cifras detrás, rechazar; la voz escribe el precio canónico (P1-3).
- **P2 · «Muestra cada cambio» no tiene interfaz**: `addRow` solo pinta inputs (`cashier.html:434-440`). **Arreglo:** marcar las filas cambiadas, nuevas o por borrar (con el precio anterior) y un resumen «3 cambios sin guardar» junto a «Guardar».
- **P2 · El plan se contradice sobre la voz del catálogo**: la cabecera y §1 siguen diciendo «pendiente» (`plan.md:4`, `:23`), §7 dice «aprobado 8-dic» (`plan.md:73`) y `ux-review.md` (segunda ronda) dice «propuesto». **Arreglo:** que §1 y la cabecera remitan a §7, y anotar que el criterio 1 queda cubierto «a mano» si la voz cae en la línea de corte.
- **P2 · La tabla de Verificación no cubre §7 ni H3**: la fila «Voz» no incluye suma a cuenta abierta, resta, «¿algo más?» ni ninguno de los casos de P1-3. **Arreglo:** agregar esos casos a la fila.
- **P2 · «Cuenta abierta» no está definida después del QR**: `create` vacía el carrito al cobrar (`cashier.html:310`). En «paga al final», si el cliente pide algo más con el QR vivo, se crea otra venta y otro QR (con tope de 3 vivos). **Arreglo:** decir en §4 que «cuenta abierta» es la que aún no se cobra; después del QR, lo nuevo es otra venta. Coincide con el supuesto del intent: «se quitan productos solo antes de generar el cobro».

## NO VERIFICADO

- **`sh scripts/py-test.sh` no corrió:** el sandbox no deja escribir el caché de jsii (EPERM) y no hay Docker para DynamoDB Local. Las pruebas de backend que dependen de la base (`test_sales`, `test_capacity`, `test_guarantees`…) no se ejecutaron sobre 88a7dc4.
- **`node --test`:** 17 de 19 pasan. Fallan las 2 de `secrets-sweep`, porque el sandbox prohíbe leer `.env` y escribir en el `TMPDIR` del sistema (`mktemp` falla). No parece culpa del código, pero no está comprobado.
- **IA con «quita un café»:** que `mistral-nemo` devuelva `café ×1` sin duda es una inferencia a partir del prompt; no lo llamé.
- **Dictado en el celular de Diego:** si devuelve cifras o palabras y si pone comas. Sigue sin verificar, como dice el plan.
- **Pantalla:** no revisé las pestañas a 390 px ni el recorrido de H2c en celular.
- **Hash:** coincide con el blob de git de `docs/changes/2026-12-08-voice-checkout/plan.md` (`git hash-object`); el `shasum` del archivo es otro, como corresponde.
