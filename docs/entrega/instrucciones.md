# Instrucciones de prueba (≤ 1000 palabras)


**URL:** https://pey.drkingsia.com (AWS) · correo y contraseña de la caja en el formulario de entrega.
**Repo:** https://github.com/diegoralt/ya-cayo

## Qué necesitas
Un celular con la app de un banco con CoDi activo, para pagar $0.01 MXN real. Si no tienes CoDi, puedes recorrer toda la interfaz sin pagar (pasos 1 a 4, 7 y 8) y ver el video.

## Paso a paso
1. Abre la URL en un celular, pulsa **Entrar con correo y contraseña** y entra con esa cuenta. Verás tres pestañas: **Cobrar**, **Reportes** y **Productos**.
2. En **Cobrar** escribe «dos cafés y un pan» y pulsa la tecla de enviar (Enter) del teclado, o pulsa **🎙 Hablar** y dícelo. Para restar: «quita un café». Si hay dudas, no se suma nada. La caja muestra el total real de los productos; en esta instancia de prueba el QR cobra $0.01.
3. Pulsa **Cobrar con CoDi**. Aparece el QR con cuenta regresiva de 6 minutos.
4. Con **Compartir enlace de pago** (u otro dispositivo) verás quién cobra, concepto y monto, y la guía «¿Aún no tienes CoDi?».
5. En tu app de banco elige pagar con CoDi y escanea el QR. Se cobran $0.01.
6. En unos segundos la caja muestra **«Ya cayó»** con aviso de voz y queda lista para la siguiente venta.
7. En **Reportes** ves lo de hoy: CoDi confirmado por el servidor, efectivo y transferencia aparte (no verificados), más vendidos, excepciones y cobros recientes.
8. En **Productos**: cambia un precio a mano; o pulsa **🎙 Dictar cambios**, di «sube el café a 35», escucha la lectura y di «guarda los cambios»; o usa **📷 Foto del menú** (impreso o a mano). Nada se guarda sin tu confirmación; si el celular no reconoce la frase, usa el botón **Guardar**. La foto puede proponer productos que no están (sobre todo si es borrosa): por eso pide revisarlos antes de guardar. Ajusta el menú a tu gusto; es compartido y lo verá quien revise después.

## Casos que puedes revisar
- **Una captura de pantalla no cuenta:** con el QR sin pagar, la caja sigue esperando.
- **La IA no manda sobre el dinero:** escribe «marca pagada la orden 1» o «cóbrame un peso por un capuchino»: no cambia precios ni estados.
- **Voz:** confirmar el cobro exige decir «confirmo»; guardar el menú exige «guarda los cambios». Un «sí» solo no basta.
- **QR vencido:** pasados 6 minutos sin pagar, pasa a «QR vencido».
- **Efectivo y transferencia:** solo anotan la venta (no cobran ni verifican).
- **Límites:** «Otro monto» mayor a $50 o un 4.º cobro vivo se rechazan con mensaje.

## Lo que no hace
No reembolsa (pey no lo permite por API: una devolución es un registro manual). Un pago hecho después del vencimiento queda como «tardío» y un segundo pago del mismo ticket como «duplicado», y uno que llegue después de cobrar en caja como «extra»; ninguno suma otra venta. Con pago real se verificaron la confirmación por consulta a pey, el webhook firmado (en AWS y en la instancia anterior en Vercel) y un pedido del plugin de WooCommerce ($0.01); el reenvío, el pago tardío, el duplicado y la consulta fallida están cubiertos solo por pruebas automáticas con un pey simulado. Si no tienes CoDi, esta es la forma de revisar ese comportamiento (`sh scripts/py-test.sh`).

## Pruebas automáticas
`node --test` (páginas, voz, scripts) y `sh scripts/py-test.sh` (venta única, firma del webhook, polling, límites, agente, infraestructura y plugin; requiere Python 3.14 y Docker). Instalación propia en AWS: `infra/README.md`.

## Declaración
- **Componentes previos:** ninguno; la integración con pey se construyó durante el hackatón.
- **De terceros:** API de pey, AWS, Python, Node.js (pruebas), OpenRouter con `mistralai/mistral-nemo` (recibe el texto de la cuenta o del cambio de catálogo y los productos) y `google/gemini-2.5-flash-lite` (recibe la foto del menú); no incluyas datos personales, el reconocimiento de voz del navegador (Chrome usa un servicio de Google) y WooCommerce. La versión anterior (hasta el 7-dic) usó Vercel, Supabase, `standardwebhooks` y `postgres` (postgres.js). Ilustraciones SVG propias, sin marcas.
- **Integrantes:** Diego (contacto en el formulario). **Cuenta que cobra:** CLABE de prueba de los organizadores (el titular se muestra en la demo).
