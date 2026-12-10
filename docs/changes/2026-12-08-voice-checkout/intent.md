# Cobro por voz con catálogo propio

- **Pidió:** Diego · 2026-12-08 · chat
- **Por qué es mediano:** dinero, producción, dato personal posible (teléfono del pagador) y más de medio día. Entrega: 15-dic 23:59.

## Lo que se pidió
> Debemos mejorar la solución que tenemos. [...] Mi visión de la solución final es un sistema donde un cliente tenga su tienda o negocio con sus productos, estos productos se cargan solo tomando una foto al menu u hoja que tenga el negocio de lo que vende, guarda la infomación y cuando quien cobra active la función de voz, se le dicte lo que debe cobrar y genere la cuenta y solicite el metodo de pago para que en base a eso se realice el cobro, si el cobro es con una transferencia o CoDi, el sistema debe tener forma de identificar que el cobro se registro correctamente, veamos que la solución se implementa para autoconsumo donde el cliente paga una vez ya tenga entregado el producto.

Respuestas (mismo día):
1. «Debe entrar antes del 15-dic para tener más oportunidades de ganar el hackatón»
2. «Un comercio por instalación, debemos ver la forma en apoyar al cliente para la conexión y configuración con pey»
3. «Los que mencionas de ejemplo están bien [cafetería, taquería, puesto], la idea es que pueda funcionar desde el celular (debemos revisar el tema de funcionar sin internet), no tenemos uno real por el momento para probar»
4. «En realiza son las 3 [consume y paga al final; toma y paga; recibe y paga], la idea es que al sistema se le diga por voz lo que se tiene que cobrar, realice la cuenta, muestre el total a pagar, se le indique el metodo de pago y avance dentro de la solución con el flujo que corresponde para realizar el pago. Tal vez con este enfoque no convenga considerar restaurantes o negocios con esta forma de pago similar para evitar cualquier fricción que pueda causar su caso de uso.»
5. «Si, se debe poder añadir a la cuenta que ya se tenga abierta, conviene también tener para eliminar?»
6. «Si, debemos tener forma de identificar si el pago no coincide con lo que el cliente pago»
7. «Verifica la parte de link de pago con pey, es dificil manejar la implementación?»
8. «Por el momento seguiremos manejando lo mismo, para mostrar en la solución tendremos el monto real de la suma de los productos, para los metodos de pago como CoDi se generar el cobró de $0.01 para la etapa de pruebas»
9. «No tenemos forma de controlar esto, debemos considerar que habrá negocios donde en el mismo momento escriben su menú en una servilleta y pueda no ser visible la letra, debe tener forma de editar la información, podemos manejar también por voz la edición?»
10. «Lo principal es en celular, el ambiente puede que sea ruidoso.»
11. «Si, por el momento enfoquemosno en el corte del día. El intentario y ticket lo dejamos para una siguiente iteración»

Al revisar el recorte (mismo día):
- Sobre el recorte: «Hay alguna forma de considerar el manejo sin internet del sistema?»
- Sobre la cuenta de tarjeta: «Si, busco acticarlo» (todavía no está activa).
- Tras proponer el punto 6: «Aprobado».

## Alcance aprobado
En este orden; congelar el 12-dic, video 13–14.
1. Catálogo editable e importación por foto, con revisión obligatoria.
2. Cuenta por voz: agregar, quitar, total y método de pago.
3. Efectivo y transferencia como registro manual, y corte del día.
4. CoDi al teléfono (push). Si no está listo al congelar, queda fuera.
5. Link de tarjeta: **condicional**, solo si la cuenta de tarjeta está activa y probada el 11-dic.
6. Sin internet: **opcional**, solo si 1–3 están terminados el 11-dic. Armar la cuenta tocando productos, ver el total y registrar efectivo; se sube al volver la señal.

Supuestos aprobados con el recorte:
- Se quitan productos solo antes de generar el cobro (pey no cancela cobros).
- Sin internet no se cobra con CoDi ni link. Si el punto 6 no entra, solo hay aviso claro.
- Un precio editado por voz se confirma en pantalla antes de guardarse.
- Configuración con pey: guía escrita; las credenciales siguen en SSM.

## Qué cuenta como terminado
Todo se comprueba desde el celular, en la instancia publicada.
1. Con una foto de un menú aparece una lista propuesta de productos y precios; se puede corregir (a mano o por voz) y nada se guarda hasta confirmar. Una foto ilegible no inventa productos: se puede capturar a mano. La caja cobra con ese catálogo.
2. Dictando el pedido se arma la cuenta, se puede agregar y quitar antes de cobrar, se escucha y se ve el total y se elige el método. Con dudas no se cobra sin revisar. Con ruido o sin dictado se puede hacer todo tocando la pantalla.
3. Efectivo y transferencia quedan registrados y rotulados «no verificado». El corte del día muestra el total por método y separa lo confirmado por el servidor de lo registrado a mano.
- Si el monto pagado con CoDi no coincide con el cobrado, la caja lo dice y no lo da por pagado. En modo de prueba la comparación es contra $0.01 y la pantalla muestra además el total de la lista.
4. (si entra) Con el teléfono del pagador llega el cobro CoDi y la caja lo confirma igual que el QR.
5. (si entra) Se genera un link de tarjeta y la caja lo marca pagado solo con la confirmación del servidor.
6. (si entra) Sin señal se arma la cuenta y se registra efectivo; al volver la señal se sube una sola vez.
- Si un precio cambia o un producto se borra después de mostrar el total, el cobro se rechaza y hay que revisar el total de nuevo; las ventas ya hechas conservan su importe.
- Una venta cuenta una sola vez en el corte aunque se reintente, se pierda una respuesta o se cambie de método; un pago CoDi que llegue después aparece como pago extra, no como otra venta.
- Hay una guía escrita para conectar la cuenta de pey.

## Modelo de amenaza
Un comercio por instalación, con un solo PIN de caja. Quien tiene el PIN puede cambiar precios.
P1:
- Un cobro marcado como pagado sin confirmación del servidor.
- Un monto cobrado distinto del que la caja mostró y confirmó.
- Un precio guardado sin que una persona lo confirme (foto, voz o IA).
- Una venta duplicada o perdida al reintentar o sincronizar.
- Un secreto o un teléfono de pagador en el repo, en logs o en respuestas públicas.
- Gasto de IA o de AWS sin tope.
- Texto de la foto, del dictado o de `concept`/`metadata` obedecido como instrucción.

Fuera del modelo (P2): el dueño o cajero que registra mal a propósito, varios cajeros concurrentes, varios comercios.

## Hechos del código que condicionan el diseño
- pey no documenta forma de detectar un SPEI común: solo CoDi (QR y push) y links de pago.
- El catálogo es fijo (`backend/catalog.py`) y la captura por reglas usa una expresión regular escrita a mano por producto; con catálogo editable las reglas deben salir de los nombres. `backend/tests/test_catalog.py` compara contra ese catálogo fijo: se reemplaza, no se borra sin sustituto.
- `MAX_BODY` es 64 KB (`backend/router.py`): una foto de celular no cabe sin reducirla; subir el tope toca el riesgo de costo ya aceptado.
- El modelo actual (`mistral-nemo`) es solo texto y el tope de gasto por llamada se calcula con los bytes de texto (`backend/agent.py`): leer fotos necesita otro modelo y otra cota.
- El servidor ya clasifica como `invalid` un pago con monto o moneda distintos (`backend/core.py`, `classify_paid`), pero la caja no lo muestra: se ve como «Esperando».
- `record_other_method` no tiene llave de idempotencia: un reintento duplica el registro. No guarda método (efectivo o transferencia) ni líneas.
- Una API key de pey admite un solo webhook; el evento del link llegaría al mismo `/webhook`, que hoy solo atiende `codi.qr.payment_received`.
- Link de pago: `POST /payment-link/create` (`successUrl` y `backUrl` HTTPS), `GET /payment-link/{id}`. La documentación no dice los requisitos de la cuenta de tarjeta, el mínimo ni la comisión. El contrato del push y su webhook no está probado.
- El router solo sirve `/`, `/pay/:token` y `/voice.js`, con CSP estricta: el modo sin internet necesita rutas nuevas.
- El dictado del navegador suele requerir red; no está probado en el celular de Diego.

## Fuera de alcance
- Inventario y ticket (siguiente iteración).
- Cuentas abiertas de restaurante («consume y paga al final»).
- Cobrar o dictar sin internet.
- Varios comercios en una instalación; reembolsos por API.

## Añadido el 10-dic (Diego)
«Agrega usar la IA para el catálogo y con guardar. Buscamos que el negocio interactúe lo menos posible con el celular y más con voz, como si fuera una persona que le están ayudando a hacer la cuenta y cobrar.»

La primera frase es este cambio. La segunda es la dirección del producto; pestañas por voz o escucha continua no entran aquí.

El mismo día: «agrega guardar por voz».
