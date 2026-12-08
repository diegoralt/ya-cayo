# Intent: cobro por voz con catálogo propio

Pedido por Diego el 2026-12-08. **Borrador**: falta cerrar lo abierto y la revisión cruzada.

## Con sus palabras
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

## Hechos comprobados que acotan el pedido
- pey no documenta forma de detectar un SPEI común: solo CoDi (QR y push) y links de pago. Efectivo y transferencia serían registro manual, rotulado como no verificado.
- Link de pago: `POST /payment-link/create`, `GET /payment-link/{id}`, webhook `payment_link.status_updated`. La documentación no dice los requisitos de la cuenta de tarjeta, el mínimo ni la comisión.
- Hoy ya existen captura con IA, dictado y confirmación por voz, y confirmación del pago por webhook y consulta. El catálogo está fijo en `backend/catalog.py`.

## Propuesta de Claude, sin aprobar
- Orden: (1) catálogo editable e importación por foto con revisión obligatoria; (2) cuenta por voz: agregar, quitar, total y método; (3) efectivo/transferencia manual y corte del día; (4) CoDi al teléfono; (5) link de tarjeta solo si la cuenta ya está activa. Congelar el 12-dic; video 13–14.
- Quitar productos solo antes de generar el cobro (pey no cancela cobros).
- Sin internet no se cobra: aviso claro, sin modo desconectado en esta entrega.
- Edición por voz con confirmación en pantalla antes de guardar un precio.
- Configuración con pey: guía escrita; las credenciales siguen en SSM.

## Abierto
Aprobar el recorte y los supuestos de arriba; si Diego puede activar una cuenta de tarjeta en el portal de pey.

## Qué cuenta como terminado
Por definir al aprobar el recorte.
