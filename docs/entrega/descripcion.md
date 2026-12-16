# Descripción del proyecto (≤ 500 palabras)

**Ya Cayó** acaba con el «ya te pagué» de las capturas de pantalla. Es una caja en el celular para cafeterías y puestos: el negocio carga su menú con una foto, arma la cuenta hablando y cobra con CoDi usando la API de pey. Solo da por pagado lo que el servidor confirma.

**Cómo funciona**
1. El menú sale de una foto o se edita a mano o por voz; nada se guarda sin confirmación.
2. El cajero dicta el pedido, escucha el total y elige el método. Con CoDi el servidor genera el QR en pey (`POST /codi/qr`), con monto fijo y 6 minutos de vigencia.
3. El servidor confirma con el webhook firmado `codi.qr.payment_received` y, de respaldo, consultando a pey. Aparece «Ya cayó». Efectivo y transferencia se anotan como no verificados y el corte del día los separa.

**Por qué es distinto**
- **Certeza:** el estado lo decide el servidor, nunca el cliente ni una captura. Reenviar el evento no duplica la venta.
- **Menos teclado:** el pedido, los cambios de menú y las confirmaciones se dictan; tocas el micrófono y hablas.
- **IA acotada:** `mistral-nemo` y `gemini-2.5-flash-lite` (vía OpenRouter) entienden pedidos, cambios de menú y fotos. Solo proponen: precios del servidor, confirmación humana y topes de gasto. Nunca cobran ni marcan pagado.
- **En AWS:** Lambda, DynamoDB y CDK; la key de IA vive en SSM.
- **WooCommerce:** un plugin cobra pedidos con CoDi contra ese mismo backend.

**Qué está verificado**
Pagos reales de $0.01 confirmados por consulta a pey en AWS (6-dic), por webhook firmado en AWS (7-dic), y por consulta y webhook firmado en la instancia anterior en Vercel (15 y 18-nov-2026). Reenvío, pago tardío y duplicado se probaron con pruebas automáticas y un pey simulado. La IA respondió en la instancia de AWS (7-dic). La voz, el catálogo con IA, guardar por voz y la foto se probaron en un celular (10-dic), la voz también con ruido moderado. En una corrida previa de 10 frases: acertó 7 y los errores quedaron marcados para revisar (las reglas acertaron 9 en ese corpus). El plugin de WooCommerce se probó con un pago real de $0.01. En la caja se muestran los totales de los productos; en esta instancia el QR cobra $0.01.

**Alcance:** una instancia con un único titular (CLABE de prueba de los organizadores; el titular se muestra en la demo); cada comercio despliega la suya con su propia cuenta y API key. Sin reembolso por API.

**Acceso:** https://pey.drkingsia.com; entrada con correo y contraseña, en el formulario de entrega.

**Tecnología:** Python y AWS (Lambda, HTTP API, DynamoDB, CDK), OpenRouter, HTML y JS sin framework. Hecho con Claude Code y Codex.
