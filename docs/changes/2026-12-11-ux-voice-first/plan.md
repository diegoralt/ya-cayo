# Plan: experiencia moderna y por voz primero (caja + pagador)

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-11 por Diego (plan en plan mode); el vocabulario de confirmación queda por ratificar antes de H1
- **Revisado por:** Codex · [review-plan-codex.md](review-plan-codex.md) (hash 051296e9216f8d08a4a6c984e98d965319921c82; 0 P0/P1, 6 P2 incorporados abajo) y [review-plan-claude.md](review-plan-claude.md)
- **Presupuesto:** Codex: seguir hasta agotar la cuota y esperar su reinicio (decisión de Diego) · Claude ≤ 50% del tope


## Contexto
Diego (11-dic) pidió que la caja se sienta moderna, fluida y por voz primero: cobrar hablando, ver lo entendido mientras se habla, y editar productos por voz desde Cobrar. Entrega 15-dic 23:59; sin atarse al tiempo. Insumos: `docs/changes/2026-12-11-ux-voice-first/{intent,review-claude,review-codex,synthesis}.md`.
Invariantes (P1, no se tocan): «pagado» solo del servidor; el cobro exige confirmación hablada explícita tras oír el total; sin cambios en backend de pagos, webhook, infra ni plugin.
Archivos: `public/voice.js` (parser puro), `public/cashier.html` (voiceFlow ~l.697, listen l.675, paintAgent, confirmSave), `public/pay.html`, pruebas en `test/voice.test.js`, `test/cashier.test.js`, `test/cashier-sale.test.js`.

## Decisión para aprobar junto con el plan: palabras de confirmación
Lista cerrada de verbos: «confirmo/confirmado/confirma», «cobra/cóbralo/cóbrale/cobrar» (con «sí» opcional delante), válidos solo 15 s tras oír total y método y si la cuenta no cambió. **Fuera:** «sí, ok, va, dale, claro, aja». La caja dice «Di cobra o confirmo»; el botón grande «Cobrar $X con CoDi» es la vía sin vocabulario. Hoy solo valen «confirmo(a/ado)» y «sí cobra(lo)» (`voice.js:77`). Riesgo acotado: un falso positivo crea un QR vivo equivocado (360 s, sin cancelación). Alternativa: dejar solo «confirmo».

## Cuello de botella con 2 o más clientes que quieren pagar
**Hoy (verificado en `create()`, `cashier.html:336-358`):** cada venta es una orden con su propio cobro; al crearlo se vacía la cuenta (`clearTicket`), así que el cajero puede armar la siguiente venta mientras la primera espera su QR. La confirmación no se cuella: cada pago llega por webhook/polling al servidor, por orden. Los cuellos reales son otros:
1. **La pantalla muestra un solo QR a la vez** (`selId`), y cambiar entre cobros vivos es buscarlos en la lista (U01). El cajero no puede enseñarle el QR al segundo cliente sin navegar.
2. **El flujo de voz es de una venta a la vez** y, tras «Listo. El QR está en pantalla», el cajero debe volver a tocar para la siguiente.
3. **Capacidad del servidor:** el límite es **3 cobros vivos por comercio** (el 4.º da 409); el 429 es otro: presupuesto de solicitudes (≈1.85 req/s de 2 con dos cajas y tres pagadores, `test_capacity.py`). Un QR vivo dura ≥ 360 s y no hay cancelación.
4. **El QR en el celular del cajero** obliga a que el cliente vea ese celular; el enlace `/pay/:token` ya permite que pague desde el suyo, pero hoy el pagador no tiene salida clara (U19).

**Qué se agrega al plan (en H2/H3/H5, sin tocar backend):**
- H2: franja «En espera» con cada cobro vivo (monto + segundos que le quedan), un toque abre su QR; la venta nueva se arma encima sin cancelar ni recrear nada. Al crear un cobro, el cajero queda en una cuenta vacía lista para el siguiente cliente.
- H3: tras «Listo, el QR está en pantalla», la voz queda lista para la siguiente venta («¿Qué hay que cobrar?») sin otro toque; comando «muéstrame el QR de …» no entra (se evalúa después).
- H5: el pagador que abre el enlace en su celular tiene su propia pantalla de pago (quita la dependencia del celular del cajero) y un aviso claro si el QR venció.
- Verificación: prueba en `test/cashier-sale.test.js` con dos cobros vivos a la vez (cambiar de uno a otro y crear un tercero no cancela ni recrea ninguno); documentar los dos límites y avisar al cajero por separado: 409 «Ya hay 3 cobros abiertos; espera a que venza o se pague uno» y 429 transitorio (reintento, sin perder cuenta ni intento).
- Fuera de alcance: subir el límite de capacidad (infra) o cancelar cobros (pey no lo permite).

## Hitos (una rama/PR por hito; revisión previa de Codex, una pasada acotada por hito)
**H1 · Parser conjunto pedido+método (defecto real).** `parseIntent` en `method` y `next`: si hay método y texto restante, devolver `{kind:'method', method, text}` (hoy `«codi y un pan»` pierde el pan; `«dos cafés y en codi»` en `next` da `mixed`). `voiceFlow` aplica `text` con `proposeText`, relee el total y solo entonces pide confirmar (un `ver` distinto ya cancela). Ampliar `confirm` según la decisión. Pruebas primero: fallan hoy con «codi y un pan» y «dos cafés y en codi»; mantener las existentes de «un pan y en efectivo» sin perder el pan.
**H2 · Presentación de la caja (U01–U03, U15).** Una superficie por momento (venta en curso vs. QR/ticket anterior), total grande, barra inferior contextual (total + orbe + acción dominante «Hablar» → «Cobrar $75 con CoDi»), microcopy sin jerga, estado vacío con intención, `theme-color`/`viewport-fit`. Sin fuentes propias, sin confeti. Verificación: capturas de 390 px antes/después (`view_server.py`, PORT 8091).
**H3 · Flujo de voz (U06, U08, U09, U11).** Transcripción en vivo (`interimResults = true` solo para mostrar; la decisión usa el resultado final), anillo estático por estado (escuchando / pensando / hablando), un solo recap (pedido+método+total en una frase), recuperación ante fallo de reconocimiento con mensajes específicos, que los avisos de pago no cancelen una lectura (`speechSynthesis.cancel()`). Pruebas con reconocimiento simulado en `test/cashier*.test.js`.
**H4 · Estados y accesibilidad (U05, U16–U18).** Progreso al crear el cobro, aviso de conexión, teclado, foco al reconstruir el menú, `aria-live` acotado. Prueba con teclado y VoiceOver.
**H5 · Pagador y reportes (U19–U21).** Salida para quien abre el enlace en su celular, titular legible, sin texto crudo del QR si falta imagen, «Total de hoy» separando CoDi confirmado de efectivo/transferencia sin verificar.
**H6 · Catálogo por voz desde Cobrar (U12–U14).** Comandos con prefijo explícito «en productos…», reutilizando `parseCatalogCommand`; el cambio queda preparado y se guarda **al cerrar o vaciar la venta** (la cuenta abierta no se toca; hoy guardar la vacía vía `clearTicket`). Alias de producto («cafecito») queda fuera (cambio de catálogo en servidor).

## Proceso
1. Esta aprobación → guardar el plan como `docs/changes/2026-12-11-ux-voice-first/plan.md`; revisión de Codex del plan (skill `medium-change`); rama `feat/ux-voice-first` + PR en español.
2. Por hito: pruebas que fallan → código → `node --test && sh scripts/py-test.sh` → pasada de Codex → push → `address-review`. Seguir hasta agotar la cuota de Codex y esperar su reinicio (decisión de Diego).
3. `.claude/STATE.md` viaja en cada PR. Sin merge, deploy ni `cdk` sin aprobación de Diego (despliegue manual, `infra/README.md`).

## Verificación end-to-end
`node --test && sh scripts/py-test.sh`; capturas de 390 px por hito; en navegador con reconocimiento real (Chrome): vender hablando de punta a punta (pedido → método → «cobra/confirmo» → QR); caso vencido y rótulos honestos para el video; revisar que ninguna ruta crea cobro sin confirmación ni marca «pagado» sin servidor.

## Correcciones de la fase 2 (mandan sobre el texto anterior)
- **H1:** el resultado conjunto aplica el fragmento (`proposeText`), resuelve dudas y **fija la versión (`v0`) después**, antes de la nueva recapitulación; cualquier edición posterior, incluso durante la lectura, la invalida. Actualizar `test/voice.test.js:64` («un pan y en efectivo» ya no es `mixed`). Pruebas del script real hasta el POST, con importes variables y un único POST con líneas y método correctos.
- **Confirmación (H1/H3):** coincidencia de frase completa, nunca palabra dentro de la frase; rechazar «voy a cobrar», «¿sí cobra comisión?», «cobra y quita el pan», «no cobres» y asentimientos. La decisión usa solo el resultado final (`isFinal`): pruebas de provisional «cobra» sin final, provisional afirmativo seguido de final negativo, varios finales, plazo vencido, edición durante recap/escucha, fallo de síntesis por turno y cancelación.
- **H2/H5:** pruebas de DOM: con `pending`, contador en cero, consulta fallida, efectivo/transferencia o pago tardío nunca se muestra sello ni texto de pago; solo `paid`/`delivered` del servidor. Los segundos de «En espera» salen del vencimiento del servidor y la franja no añade consultas.
- **H3:** tras un cobro creado la voz **no** abre el micrófono sola: queda lista tras un toque en «Hablar» (mostrador ruidoso).
- **H5:** el pago desde el mismo celular no se promete: `pay.html` hoy manda a otro dispositivo (`pay.html:58-62`); especificar y probar la acción realizable antes de afirmarla.
- **H6:** definir «cerrar» (cobro creado o «Vaciar»), leer y confirmar el borrador completo antes de persistir, esperar el PUT/recarga antes de la venta siguiente; fallo o conflicto conserva el borrador. **Deshacer** entra (intent.md:11): alta, cambio de precio y eliminación se pueden revertir mientras el borrador no se guardó. Pruebas: PUT lento, fallo, conflicto de versión, vaciado manual, pedido nuevo durante el guardado.

## Hitos
- [x] H1 (pedido+método conjunto y palabras «confirmo/confirma/cobra/cóbralo/cóbrale/cobrar», sin «sí/ok/dale»; vocabulario aceptado por Diego el 11-dic) Parser/flujo conjunto pedido+método y confirmación ratificada · valida: `node --test`
- [ ] H2 (hecho: una superficie por momento, franja «En espera», total grande, theme-color, barra inferior con micrófono y «Cobrar $X con CoDi», microcopy «cuenta», estado vacío; capturas de 390 px: solo «después», tomada en la sesión; sin «antes») Presentación de la caja y franja «En espera» · valida: `node --test` + capturas de 390 px (a mano, se dice)
- [ ] H3 (hecho: transcripción provisional visible y decisión solo con el resultado final; anillo estático por estado; micrófono bloqueado/sin micrófono/sin red con mensaje propio; avisos de pago retenidos mientras la voz lee o escucha y dichos al terminar, y `say()` ya no cancela la cola. Fuera por decisión de Diego (12-dic): el recap sigue siendo total+método, sin nombrar el pedido) Flujo de voz · valida: `node --test`
- [ ] H4 (hecho: «Creando cobro…» en la acción y en el aviso, foco al cobro mostrado, `interactive-widget=resizes-content` para que la barra suba con el teclado (comprobado en Pixel 9 Pro), filas del editor nombradas por producto; la alerta de conexión ya existía. Fuera: «última consulta hace…», `aria-live` más fino, VoiceOver/TalkBack a mano) Estados y accesibilidad · valida: `node --test` + teclado/VoiceOver (a mano)
- [ ] H5 (opción 1 de Diego, 12-dic: la pantalla del pagador no promete pagar desde el mismo celular; sin QR avisa en vez de imprimir el texto crudo; «Confirmado hoy (CoDi)» ya no suma lo no verificado. Los cambios los propuso Qwen local (`tmax-9b`) y Claude los revisó y corrigió. Fuera: salida al banco, aviso largo de pago tardío) Pagador y reportes · valida: `node --test && sh scripts/py-test.sh`
- [ ] H6 (hecho: «en productos…» prepara cambios en un borrador en memoria, con «deshaz» y botón Deshacer; se leen completos al cerrar la venta y solo el botón «Guardar productos» persiste, con la cuenta cerrada; fallo o conflicto conservan el borrador y la venta siguiente espera el PUT. Fuera: alias de producto, borrador tras recargar la página, guardar por voz. Código de ayuda propuesto por Qwen local y corregido por Claude) Catálogo por voz con guardado diferido y deshacer · valida: `node --test && sh scripts/py-test.sh`
