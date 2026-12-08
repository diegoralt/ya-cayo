# Descripción del proyecto (≤ 500 palabras)

**Ya Cayó** acaba con el «ya te pagué» de las capturas de pantalla. Es una caja de mostrador que cobra con CoDi usando la API de pey y solo da por pagado lo que el servidor confirma.

**Cómo funciona**
1. El cajero crea el cobro y el servidor genera el QR en pey (`POST /codi/qr`), con monto fijo y 6 minutos de vigencia.
2. El cliente paga con su banco. El servidor confirma con el webhook firmado `codi.qr.payment_received` y, de respaldo, consultando a pey.
3. Aparece el sello «Ya cayó» con alerta de voz y se habilita **una sola entrega**. Reenviar el evento no la duplica, y un pago tardío o repetido queda marcado sin nueva entrega.

**Por qué es distinto**
- **Certeza:** el estado lo decide el servidor, nunca el cliente ni una captura.
- **Medible:** tiempo de cobro, latencia de confirmación y entregas por orden salen del servidor.
- **Agente de captura con IA:** de «dos cafés y un pan» propone productos y cantidades (`mistral-nemo` vía OpenRouter). La IA hace la captura del mostrador (autonomía del comercio: menos tecleo y menos montos a mano); el cajero y el servidor conservan cada decisión de dinero (control: precios del catálogo del servidor, confirmación humana, topes, pago solo confirmado por el servidor). Cubre solo los cobros CoDi iniciados en Ya Cayó; efectivo, tarjeta y transferencia siguen como hoy. La IA nunca cobra ni marca pagado o entregado. Las dudas bloquean el cobro; si la IA falla, propone por reglas y lo dice.
- **En AWS:** el agente corre en Lambda con DynamoDB y CDK; la key de IA vive en SSM y el gasto tiene tope por llamada y por día.
- **WooCommerce:** un plugin cobra pedidos con CoDi contra ese mismo backend.

**Qué está verificado**
Pagos reales de $0.01 confirmados por consulta a pey en AWS (6-dic), y por consulta y webhook firmado en la instancia anterior en Vercel (15 y 18-nov-2026); el webhook en AWS aún no se ha probado con pago real. Reenvío, pago tardío y duplicado se probaron con pruebas automáticas y un pey simulado. La IA respondió en la instancia de AWS (7-dic). En una corrida previa de 10 frases: acertó 7 y los errores quedaron marcados para revisar (las reglas acertaron 9 en ese corpus). El plugin de WooCommerce no se ha probado con un pago real. En el video el total de lista es ilustrativo y el cobro real es de $0.01.

**Alcance:** una instancia con un único titular (CLABE de prueba de los organizadores; el titular se muestra en la demo); cada comercio despliega la suya con su propia cuenta y API key. Sin reembolso por API.

**Acceso:** https://pey.drkingsia.com; PIN de la caja en el formulario de entrega.

**Tecnología:** Python y AWS (Lambda, HTTP API, DynamoDB, CDK), OpenRouter, HTML y JS sin framework. Hecho con Claude Code y Codex.
