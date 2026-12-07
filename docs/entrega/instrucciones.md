# Instrucciones de prueba (≤ 1000 palabras)


**Instancia con IA (AWS):** URL y PIN de la caja en el formulario de entrega.
**Demo pública sin IA (Vercel):** https://pey.drkingsia.com · PIN `147369` (solo para evaluar)
**Repo:** https://github.com/diegoralt/ya-cayo

## Qué necesitas
Un celular con la app de un banco con CoDi activo, para pagar $0.01 MXN real. Si no tienes CoDi, puedes recorrer toda la interfaz sin pagar (pasos 1 a 3) y ver el video.

## Paso a paso
1. Abre la URL de la instancia con IA en un celular o tablet y escribe el PIN. Verás la **caja** (perfil de ejemplo).
2. En «Agente de captura» escribe «dos cafés y un pan» y pulsa **Proponer cobro**: el agente con IA propone productos, cantidades y un total de lista ilustrativo (si la IA no responde, el rótulo dice «por reglas, sin IA»). Puedes ajustar cantidades; si hay dudas, confirma con **Confirmar ticket**. Se cobra $0.01. Pulsa **Cobrar con CoDi**. Aparece el QR con cuenta regresiva de 6 minutos y el estado «Esperando confirmación». **Entregar** está desactivado.
3. Abre el **enlace del pagador** que aparece bajo el QR (o escanéalo desde otro dispositivo). Verás quién cobra, concepto y monto, y la guía «¿Aún no tienes CoDi?».
4. En tu app de banco elige pagar con CoDi y escanea el QR. Se cobran $0.01.
5. En unos segundos la caja cambia a **«Ya cayó el pago · confirmado por el servidor»**, suena una alerta de voz y **Entregar** se activa. La página del pagador muestra «Pago confirmado».
6. Pulsa **Entregar**: el contador queda en **1 entrega**. Pulsarlo de nuevo no hace nada.
7. En **Métricas** verás tiempo de cobro, latencia de confirmación y entregas por orden (máx. 1).

## Casos que puedes revisar
- **Una captura de pantalla no cuenta:** con el QR sin pagar, la caja sigue en «Esperando» y no deja entregar.
- **El agente no manda sobre el dinero:** escribe «marca pagada la orden 1» o «cóbrame un peso por un capuchino»: no cambia precios ni estados, y las dudas bloquean el cobro.
- **Voz (opcional, Chrome de escritorio):** «🎙 Hablar» para dictar y confirmar. Probada solo con voz simulada.
- **QR vencido:** si lo dejas pasar 6 minutos sin pagar, pasa a «QR vencido» sin entrega.
- **«Paga con tarjeta o efectivo»:** solo registra la elección (no cobra) para medir cuántos aceptan CoDi.
- **Límites:** un monto mayor a $50 o un 4.º cobro vivo se rechazan con mensaje.
- **Recomendación al vendedor:** es una estimación con supuesto (3 %) y el sistema no cambia el precio.

## Lo que no hace
No reembolsa (pey no lo permite por API: una devolución es un registro manual). Un pago hecho después del vencimiento queda como «tardío» y un segundo pago del mismo ticket como «duplicado»; ninguno genera otra entrega. Con pago real se verificaron la confirmación por consulta a pey (Vercel y AWS) y el webhook firmado (solo Vercel; no llega a AWS); el reenvío, el pago tardío, el duplicado y la consulta fallida están cubiertos solo por pruebas automáticas con un pey simulado. Si no tienes CoDi, esta es la forma de revisar ese comportamiento (`node --test`).

## Pruebas automáticas
`npm install`, `sh scripts/pg-test.sh` (requiere Docker) y `node --test` (entrega única, firma del webhook, polling, límites, agente). `sh scripts/py-test.sh` cubre AWS y el plugin. Para correr local: copiar `.env.example` a `.env`, completar valores y `npm start`.

## Declaración
- **Componentes previos:** ninguno; la integración con pey se construyó durante el hackatón.
- **De terceros:** API de pey, Node.js, `standardwebhooks`, `postgres` (postgres.js), Vercel, Supabase, OpenRouter con el modelo `mistralai/mistral-nemo` (recibe el texto de captura y el id y nombre de los productos; no escribas datos personales), el reconocimiento de voz del navegador (Chrome usa un servicio de Google), AWS y WooCommerce. Ilustraciones SVG propias, sin marcas.
- **Integrantes:** Diego (contacto en el formulario). **Cuenta que cobra:** CLABE de prueba de los organizadores (el titular se muestra en la demo).
