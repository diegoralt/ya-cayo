# Plan: cobro por voz con catálogo propio

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-08 por Diego (la corrección del catálogo por voz quedó definida en §7 y §7.1)
- **Revisado por:** Codex · `review-plan-codex.md` (hash 7a950f7) y `verification-p1-codex.md` (hash 453f784)
- **Presupuesto:** Codex ≤ 6% semanal · Claude ≤ 30M de peso, contados desde el intent. Diego: «Avanza con el proceso que tenemos definido, una vez alcancemos el tope de Codex ajustamos para ir con Claude en su lugar».

Entrada: `intent.md`, `synthesis.md`. Congelar el 12-dic; video 13–14; entrega 15-dic 23:59.

Este plan cubre los puntos 1–3 del alcance, el aviso de monto que no coincide y la guía de pey. Los puntos 4–6 no están diseñados aquí (ver «Condicionales»).

## 1. Catálogo editable (`backend/catalog.py`, `backend/router.py`, `backend/agent.py`, `public/cashier.html`)

- Un solo elemento `CATALOG / _` = `{version, items:[{id, name, plural?, priceCents}]}`. Sin elemento = semilla actual (versión 0).
- Límites del servidor: 1–30 productos, nombre 1–30 caracteres, sin nombres repetidos (comparados sin acentos ni mayúsculas), `priceCents` entero 1..100000. Así el elemento queda bajo 4 KB (1 RCU).
- `PUT /api/catalog {version, items}` (con PIN): escritura condicional por versión, 409 si cambió. El servidor conserva los ids conocidos y asigna los nuevos.
- `build_ticket`, `propose_by_rules`, `shape_proposal`, `request_body` y `validate_ai` reciben el catálogo como argumento, con la semilla por defecto (`test_catalog.py` no cambia).
- Patrón por reglas: el de la semilla mientras el nombre no cambie; si no, se deriva del nombre con `re.escape` y plural `s`/`es`. No se guarda.
- Nombres solapados («Café» y «Café frío»): de las coincidencias que se pisan solo cuenta la más larga, así «un café frío» es un solo producto.
- Prompt de captura sin «cafetería» (se actualiza la comparación fijada en `test_agent.py`).
- **Tope de la IA:** `max_cost_microusd` cuenta los bytes del catálogo; con `AGENT_MAX_CALL_MICROUSD=50`, un catálogo grande apagaría la IA en silencio. Se sube a 200 en `infra/stack.py` (diario igual: US$0.10), con una prueba: catálogo máximo + texto máximo ≤ tope.
- Editor en la caja: lista de nombre y precio, agregar, borrar y «Guardar». Nada se escribe antes de «Guardar».
- Corrección por voz: un comando general (§7 y §7.1). Lo pidió Diego (8-dic) junto con el diseño de la app: el campo de precio no ofrece micrófono en su celular. Si cae en la línea de corte, el criterio 1 de `intent.md` queda cubierto «a mano».

## 2. Venta única y registro manual (`backend/core.py`, `backend/router.py`, `public/cashier.html`, `public/pay.html`)

- El id de venta es el `attempt` actual, fijo por carrito: deja de depender del método (`cashier.html:260`) y se guarda con el carrito en `sessionStorage` para sobrevivir una recarga.
- `method` estricto: `codi` | `cash` | `transfer`; cualquier otro es 400 (hoy crearía un QR).
- Con `lines`, la caja manda `catalogVersion`, la versión con la que mostró el total. Orden de comprobación: primero si la venta ya existe (devuelve lo ya creado), después 409 si la versión cambió (también si dos precios cambian y la suma queda igual). La caja recarga el catálogo y pide revisar el total.
- La orden CoDi guarda `lines` y `list_cents`.
- Registro manual: `RECORD / <saleId>`, escrito solo si no existe; guarda método, líneas, total de lista y orden ligada. Reintentar no duplica.
- **QR vivo y paga en efectivo (decisión A):** `POST /api/orders/<id>/manual {method}`, con confirmación en pantalla. Una transacción escribe el `RECORD` y marca la orden `manual_method`, condicionada a `status = pending` y `ver`. Si CoDi ya está pagado: 409.
- Un pago que llegue sobre una orden con `manual_method` se clasifica `extra` (no la pasa a pagada ni habilita «Entregar»); la caja dice «pago extra: devolver a mano». `late` e `invalid` siguen igual.
- Crear CoDi para una venta que ya tiene registro manual: 409.
- Órdenes de la tienda (`attempt` `wc-…`): no admiten registro manual.
- La página del pagador deja de mostrar el QR de una orden con `manual_method`.
- Efectivo y transferencia se rotulan «no verificado». Desaparece el «pago simulado».
- Monto que no coincide: `order_view` expone `invalid` y la caja muestra «Monto no coincide · no está pagado».

## 3. Corte del día (`backend/core.py`, `backend/router.py`, `public/cashier.html`)

- `GET /api/day` (con PIN, hoy en CDMX; UTC−6 fijo con comentario `ponytail:`). Se pide al abrir el corte, no por polling.
- CoDi confirmado por fecha de pago (cobrado y total de lista por separado, porque en prueba se cobra $0.01); efectivo y transferencia por fecha de registro, aparte y como «no verificado».
- Excepciones: `extra`, `duplicate`, `late`, `invalid`. Nunca suman como otra venta.

## 4. Cuenta por voz (`public/voice.js`, `public/cashier.html`)

- Dictar agrega a la cuenta abierta; «quita …» resta; lo demás se propone con `/api/agent` y la caja suma o resta las líneas.
- Tras cada cambio se dice y se muestra el total y se pregunta «¿algo más o cómo paga?».
- Métodos: efectivo, transferencia, CoDi. «Tarjeta» responde que todavía no está disponible.
- Se mantiene la confirmación hablada explícita antes de cobrar, y los botones hacen todo sin voz.

## 5. Foto del menú (`backend/agent.py`, `backend/router.py`, `infra/stack.py`, `public/cashier.html`)

- `<input type=file accept=image/* capture=environment>`; la caja reduce a ≤1600 px de lado y JPEG. La CSP no cambia.
- `POST /api/catalog/photo` (con PIN): tope de cuerpo 480 KB solo en esa ruta (las demás siguen en 64 KB). El servidor exige JPEG y ≤1600 px leyendo la cabecera: de ahí sale la cota de tokens.
- Modelo `google/gemini-2.5-flash-lite` (US$0.10 / 0.40 por millón, admite imagen, `response_format` y `temperature`; consultado el 8-dic). `provider.max_price` con esos dos precios, sin razonamiento, `max_tokens` 1500.
- Candado y gasto propios (`photo:lock`, `photo:spend`): reserva 3000 µUSD por llamada, diario 100000. Peor caso estimado ≈900 µUSD (3000 tokens de entrada y 1500 de salida); los tokens por foto no están verificados y H4 los contrasta con el costo real antes de dar el tope por válido. Llamada ≤18 s, candado 25 s, Lambda 28 s.
- Respuesta validada: ≤30 pares nombre y precio; precio ilegible = vacío, que la persona debe llenar. Solo propone: entra al borrador del editor junto a la foto, y guarda «Guardar».
- La foto no se guarda ni se registra; los errores de esta ruta no incluyen cuerpo ni respuesta. Aviso visible: OpenRouter recibe la foto.

## 6. Guía de pey

`docs/configurar-pey.md`: cuenta, API key, webhook único y parámetros de SSM por nombre, sin valores.

## 7. Diseño en celular (`public/cashier.html`, `public/pay.html`, `public/voice.js`, `backend/`)

Detalle, hallazgos y capturas: [ux-review.md](ux-review.md) (la «Segunda ronda» manda). **Aprobado por Diego el 8-dic:**

- **Componentes:** se mantienen, modifican o eliminan según `ux-review.md` (P2). Se quita «Entregar» (el pago es después de recibir): al confirmarse el pago, «Ya cayó» y la siguiente venta. El servidor conserva su ruta.
- **Modo de prueba:** el rótulo «CoDi cobra $0.01» existe solo cuando el cobro difiere del total de lista (modo de prueba); en modo real se muestra y cobra el total. La instancia publicada sigue en prueba.
- **Navegación:** tres pestañas: Cobrar, Reportes y Productos. «Reportes» sustituye a Métricas: total de hoy, barras por método (confirmado aparte de «no verificado»), más vendidos, excepciones y recientes. Solo hoy, barras en CSS, sin librerías. «Más vendidos» suma las líneas ya guardadas en `/api/day`.
- **Voz en Productos:** un comando general («sube el café a 28, agrega té a 20, quita el jugo»), por reglas en `voice.js` con prueba en `test/voice.test.js`. Solo llena el borrador y muestra cada cambio; escribe «Guardar» con un toque. Producto ambiguo o desconocido: no cambia nada. Es catálogo, no inventario. El mismo micrófono arma la cuenta en Cobrar.
- **Sin verificar:** dictado en el celular de Diego y si devuelve cifras o palabras.
- **Línea de corte si el tiempo no alcanza (en este orden):** pulido P3, pestañas (queda la página única reordenada), voz del catálogo (se corrige a mano).
- Se mantienen pruebas que fijan decisiones: enlace `/pay/`, aviso «OpenRouter recibe el texto», sin `innerHTML` con datos y el bloque de la cuenta aislado.

### 7.1 Definiciones para H3 (cierran los P1 de `review-plan-claude.md`; **aprobado por Diego el 9-dic**)

**Cuenta abierta** = la que aún no se cobra. Después de generar el QR o registrar el cobro, lo nuevo es otra venta.

1. **Sumar, no reemplazar.** «Agregar» (escrito o dictado) suma las líneas propuestas a la cuenta, con tope de 20 por producto. Si el tope recorta, es duda. **Una propuesta con dudas no suma nada:** la cuenta queda igual y se guarda como `pending` (sus dudas y líneas), que desactiva cobrar, efectivo y transferencia. Se muestra solo como texto («No agregué nada: 2 cafés · no reconocí: un pastel»), nunca en la lista de la cuenta ni junto a «Confirmar ticket». `pending` se borra con la siguiente propuesta, al tocar un producto, con «Vaciar» o con «Descartar». Repetir el pedido parte de la cuenta anterior. «Descartar» es un botón nuevo que solo borra `pending`; `pending` se guarda y se comprueba donde hoy `blocked` (recarga y confirmación hablada); una resta con dudas dice «No quité nada: …». El bloqueo se acumula (`blocked = blocked || …`) para ediciones y cambios de catálogo: una propuesta limpia nunca desbloquea; solo «Confirmar ticket» o vaciar la cuenta. La voz pasa al método solo si la cuenta no está bloqueada ni hay `pending`; si lo está, dice «Hay dudas: revisa el ticket». Todo esto vive en el bloque que corta `cashier.test.js`.
2. **Restar.** Es resta solo si la frase **empieza** con `quita`, `quítale`, `elimina`, `borra`, `sin`, `menos` o `ya no (quiere|quiero)`. Se quita el verbo, el resto va a `/api/agent` y la caja resta las líneas que vuelvan. Si la propuesta trae dudas, o un producto no está en la cuenta o quedaría bajo 0, no cambia nada y lo dice. Un verbo de resta en otra posición («un pan y quita el café»): no cambia nada y pide decirlo por separado. Además, el servidor marca `incomplete` («¿quitar o agregar?»), con IA o por reglas, cualquier texto de captura que case `no`, `sin`, `menos`, `quit…`, `sac…`, `elimin…` o `borr…` (sobre el texto sin acentos y por palabra completa, no subcadena; más amplio que la lista del navegador: un falso positivo solo cuesta una duda).
3. **Paso «¿algo más o cómo paga?»** (`parseIntent`, paso `next`): «no», «no gracias», «nada más», «es todo», solo como frase completa → pregunta el método; verbo de resta al inicio → resta; cualquier otra frase con «no» o con un verbo de resta en otra posición → no cambia nada y dice «No entendí: di el método o "quita …"»; un método → ese método; «cancela» u «olvídalo» → detiene sin cobrar y conserva la cuenta; lo demás → pedido. La confirmación hablada no cambia.
4. **Voz del catálogo** (`voice.js`, sin IA):
   - Las órdenes se cortan antes de cada verbo (`sube`, `baja`, `cambia`, `pon`, `agrega`, `añade`, `quita`, `borra`, `elimina`), no por coma ni por «y».
   - Precio: lo que sigue al **último** « a ». Cifras con punto decimal opcional, o palabras de 1 a 1000, más «con N (centavos)», con N de 1 a 99, y «pesos» opcional. Cualquier palabra sobrante, dos números seguidos («28 50»), una coma de millares o un valor fuera de 0.01–1000: la orden falla.
   - Producto: nombre exacto sin acentos, o su plural `s`/`es`, sin artículo inicial; nunca subcadena («café» no es «Café frío»). Se compara contra las filas del borrador. «Agrega X» que ya existe: falla. Precio de un producto que no existe: falla.
   - **El comando es atómico:** si una orden falla, no cambia nada y se nombra la que falló.
   - Escribe el precio canónico («28.50»). Las filas nuevas, cambiadas o quitadas se marcan, con el aviso «N cambios sin guardar».
5. **Modo y borrador.** El micrófono hace lo de la pestaña abierta; cambiar de pestaña detiene la voz. Entrar a Productos no reconstruye un borrador con cambios sin guardar.
6. **Pruebas fijadas que se extienden**, sin perder aserciones: `test/cashier.test.js` (la expresión `blocked = p.incomplete` pasa a la acumulada, más «bloqueada + propuesta limpia sigue bloqueada»), `test/voice.test.js` (stubs nuevos del `vm`; agregar, restar, «algo más», confirmación inválida tras cambiar la cuenta; con pan ×1, «dos cafés y un pastel» deja la cuenta igual, desactiva los botones de cobro y dice «No agregué nada», y luego «dos cafés» da pan ×1 y café ×2; «no quiere el pan», «no, quita el pan» y «saca el café» dejan la cuenta igual; «treinta y cinco», «28 50», sin comas, «café» contra «Café frío», orden fallida, «1,000», nombre con cifras; las listas exactas de lo dicho y la regla de tarjeta no cambian) y `test_agent.py` (verbo de resta, «no quiere el pan» y «saca el café» → `incomplete`). `test/cashier-sale.test.js` sigue sin cambios: nada nuevo de DOM al arrancar.
7. **Rótulo en prueba:** Reportes dice «N cobros CoDi confirmados (cobraron $X) · total de lista $Y», no que el total de lista fue confirmado.

**Decidido por Diego (9-dic):** los pedidos de la tienda WooCommerce no entran en Reportes ni en cobros recientes (la tienda lleva su propio corte); se siguen conciliando igual.

### 7.2 IA para el catálogo (pedido de Diego del 10-dic; sustituye el «sin IA» de 7.1.4)

- Las reglas van primero (gratis y sin cambios). Solo si fallan y hay IA, la caja manda lo dictado y el borrador a `POST /api/catalog/command` (con PIN).
- La IA propone `price`, `add` y `remove` sobre las filas enviadas. El servidor valida todo o nada: referencia conocida y sin repetir, precio de $0.01 a $1000, nombre nuevo válido, no repetido y dicho en la frase, y sin dudas.
- Solo llena el borrador; descarta la respuesta si el borrador cambió.
- **Guardar por voz (aprobado por Diego el 10-dic):** la caja lee toda la diferencia entre el borrador y el catálogo guardado y solo escribe si oye «guarda los cambios» en 15 s con el borrador igual. «Sí» no basta; otro cambio dictado en ese momento entra al borrador y se vuelve a leer todo. Si no puede leerla, falta un precio o son más de 6 cambios, no guarda por voz. El botón sigue igual.
- Mismo modelo, candado y presupuesto que la captura. Revisión: [review-7.2-claude.md](review-7.2-claude.md).

## Condicionales (cada uno exige anexar su diseño a `plan.md` y repetir la fase 2)

En este orden y solo si H1–H4 están en verde antes de congelar:
- Push CoDi: sin fecha propia; si no está listo al congelar el 12, queda fuera. El teléfono no se guarda ni se registra.
- Link de tarjeta: solo con la cuenta activa y probada el 11-dic.
- Sin internet: solo si 1–3 terminan el 11-dic. Si no entra, queda el aviso actual y los botones de cobro deshabilitados.

## Verificación

`node --test && sh scripts/py-test.sh` en cada hito. Pruebas nuevas:

| Criterio | Prueba |
|---|---|
| Catálogo | versión en conflicto, límites, patrón de nombre con símbolos, nombres solapados, catálogo máximo bajo el tope de la IA |
| Precio cambiado | 409 al editar con la cuenta abierta, incluso con la misma suma; el reintento de una venta creada no da 409 |
| Venta única | reintento, cambio de método, registro sobre QR vivo, pago posterior (`extra`), pago previo (409) |
| Monto | pey simulado con otro monto: `invalid` visible |
| Corte | cruce de medianoche CDMX, pago tardío, pago extra |
| Voz | `test/voice.test.js`: agregar, quitar, efectivo contra transferencia, tarjeta |
| Foto | cuerpo grande, no JPEG, dimensiones fuera, respuesta inválida, gasto agotado, nada escrito sin `PUT` |
| Sin regresión | tienda WooCommerce, webhook, y topes de `test_capacity.py` (suben una lectura donde se lee el catálogo) |

## Producción y vuelta atrás

- Las pruebas en celular se hacen con `cdk diff` + `cdk deploy` **desde la rama**, con aprobación de Diego cada vez, y `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`.
- **Un solo PR** al final, por la cuota de Codex.
- Sin migración: solo elementos nuevos.
- **Base de retorno:** el primer commit de la rama es `main` más lo mínimo para entender `manual_method` (`classify_paid` → `extra`, y el pagador sin QR), con su prueba: venta manual + pago posterior → `extra`, sin pasar a pagada. Vuelta atrás = desplegar ese commit, **nunca `main` a secas** (daría `valid` a ese pago y habilitaría «Entregar»). Al volver, el catálogo es otra vez la semilla.

## Hitos

- [x] H0 (9-dic) Base de retorno commiteada · valida: `node --test && sh scripts/py-test.sh`
- [x] H1 (9-dic) Catálogo en DynamoDB con la semilla, editor y cobro QR sin regresión, probado en el celular · valida: `node --test && sh scripts/py-test.sh` + prueba manual de Diego (editar precio, cobrar QR de $0.01) · pasó el 8-dic; sin micrófono en el campo de precio
- [x] H2 (10-dic) Venta única, efectivo y transferencia, monto que no coincide y corte · valida: `node --test && sh scripts/py-test.sh`
- [x] H2b (9-dic) Componentes: textos y piezas de producto final, sin «Entregar», sin Métricas ni Recomendación, rótulo de prueba solo cuando aplica · valida: `node --test && sh scripts/py-test.sh` + recorrido a 390 px
- [x] H2c (9-dic) Pestañas Cobrar / Reportes / Productos y reportes · valida: `node --test && sh scripts/py-test.sh` + prueba de Diego
- [x] H3 (10-dic) Cuenta por voz y voz del catálogo · valida: `node --test && sh scripts/py-test.sh` + prueba manual de Diego con ruido · Diego: «Todo está funcionando sin problema»; con ruido moderado funcionó bien
- [ ] H4 (11-dic) Foto del menú · valida: `node --test && sh scripts/py-test.sh` + 3 fotos de Diego (impresa, a mano, ilegible), anotando el costo real que reporte OpenRouter · 10-dic: una llamada en logs, 356/124 tokens, 85 µUSD (reserva 3000); segunda llamada (a mano) 356/53 tokens, 57 µUSD; impresa y a mano bien; ilegible: reconoció 2 y agregó 2 que no eran (solo en el borrador); con la instrucción ajustada sigue igual. Diego (10-dic) acepta el límite a cambio de una revisión explícita antes de guardar lo leído de una foto; sustituye «no inventa productos» del criterio 1
- [x] H5 (12-dic) Guía, recorrido completo en el celular de los criterios de «terminado» y congelar · valida: manual de Diego · 10-dic: 1 y 3–7 bien; 2 a medias (quitar y agregar en una sola frase) y en 6 se veían errores crudos del navegador al cobrar sin señal; corregidos en `fix/voice-edits`, Diego repitió 2 y 6 en la instancia publicada y pasan

## Sin verificar

- Tokens que consume una foto de 1600 px y calidad con letra a mano.
- Dictado y cámara en el celular de Diego.
- Cuota de Codex suficiente para la revisión previa y la del PR.
