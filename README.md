# Ya Cayó

Caja de mostrador en el celular: el negocio carga su menú con una foto, arma la cuenta por voz y cobra con CoDi mediante la API de pey. Solo da por pagado lo que el servidor confirma (webhook firmado o consulta a pey); ninguna captura de pantalla cuenta como pago. Efectivo y transferencia se anotan como no verificados.

- **En vivo:** https://pey.drkingsia.com (AWS, con IA). El correo y la contraseña de la caja van en el formulario de entrega.
- **Prueba en 1 minuto:** abre la URL → **Entrar con correo y contraseña** → en «Cobrar» escribe «dos cafés y un pan» → **Agregar** → **Cobrar con CoDi** (cobra $0.01; el total de lista es ilustrativo). Pasos completos y casos a revisar: [Cómo probar](#cómo-probar-para-el-jurado).
- **Si la URL no responde:** vuelve a intentar en unos minutos.
- **Descripción e instrucciones de prueba:** `docs/entrega/`. Pruebas automáticas: `node --test && sh scripts/py-test.sh`.

## Cómo probar (para el jurado)
Una sola instancia, en AWS: https://pey.drkingsia.com, con la cuenta del formulario de entrega. Confirma con el webhook firmado de pey y, de respaldo, consultando a pey (al consultar y con un barrido cada 5 min).

Sin celular con CoDi puedes recorrer los pasos 1 a 3 y ver el video; el pago real cuesta $0.01 MXN.

1. Abre la URL en un celular o tablet pulsa **Entrar con correo y contraseña** y entra con la cuenta del formulario: verás la **caja**.
2. En «Armar la cuenta» escribe «dos cafés y un pan» y pulsa **Agregar** (o pulsa **🎙 Hablar** y dícelo). Escribe «quita un café» para restar. Si hay dudas, no se suma nada y no se puede cobrar. En modo de prueba se cobra $0.01 y la pantalla muestra también el total de la lista. Pulsa **Cobrar con CoDi**.
3. Aparece el QR con cuenta regresiva de 6 minutos. Una captura de pantalla no cuenta como pago.
4. Pulsa **Compartir enlace de pago** o escanea el QR con la app de tu banco con CoDi activo y paga $0.01.
5. En unos segundos la caja muestra el sello **«Ya cayó»** con aviso de voz y queda lista para la siguiente venta.
6. En **Reportes** ves lo de hoy: CoDi confirmado, aparte efectivo y transferencia (no verificados), más vendidos, excepciones y cobros recientes.
7. En **Productos** edita precios a mano, por voz («sube el café a 35»; para guardar di «guarda los cambios») o con **📷 Foto del menú**. La foto y la voz solo llenan el borrador: nada cambia hasta guardar. Ajusta el menú a tu gusto; es compartido y lo verán los siguientes revisores.

**Casos que puedes revisar:** un QR sin pagar pasa a «Vencido» a los 6 minutos; **Efectivo** y **Transferencia** anotan la venta sin verificarla; «Otro monto» mayor a $50 y un 4.º cobro vivo se rechazan con mensaje.

**Probado con pago real:** $0.01 confirmado por el webhook firmado en la instancia anterior en Vercel, con entrega única y reenvío del mismo `webhook-id` sin duplicar (18-nov-2026), confirmado por consulta a pey en AWS (6-dic-2026) y por el webhook firmado en AWS (7-dic-2026). **No se probó con pago real:** pago tardío, duplicado y consulta fallida; están cubiertos por pruebas automáticas con un pey simulado. Si el webhook no llega, confirman la consulta a pey y el barrido (ventana de 30 min).

**Si algo falla:** recarga la caja; la sesión dura 12 horas; si terminó, vuelve a entrar. **Salir** la cierra.

## Instalar tu propia instancia
Corre en tu cuenta de AWS; no hay servidor local. Pruebas: `node --test` y `sh scripts/py-test.sh` (Node 24, Python 3.14 y Docker; usan un pey simulado, sin red ni credenciales de pey). Despliegue, secretos en SSM y parámetros: `infra/README.md`. Cada comercio usa su propia cuenta y API key; ningún secreto va al repo.

### Configurar pey y CoDi
Cuenta, API key, webhook y parámetros por nombre: [`docs/configurar-pey.md`](docs/configurar-pey.md).

### Despliegue (AWS)
Lambda, HTTP API y DynamoDB con CDK, con el dominio propio en API Gateway y el DNS **sin proxy** (DNS only): `infra/README.md`.

## IA: cuenta, catálogo y foto del menú
La IA hace la captura del mostrador (autonomía del comercio: menos tecleo y menos montos a mano); el cajero y el servidor conservan cada decisión de dinero (control: precios del catálogo del servidor, confirmación humana, topes, pago solo confirmado por el servidor). La IA nunca cobra, ni marca pagado, ni guarda precios por su cuenta.

- **Qué hace:** de un texto como «dos cafés y un pan» propone productos y cantidades del catálogo del servidor; de un cambio dicho libremente («súbele dos pesos al café») propone el cambio al catálogo; de una foto del menú propone productos y precios. Modelos vía OpenRouter: `mistralai/mistral-nemo` (texto) y `google/gemini-2.5-flash-lite` (foto).
- **Qué no puede hacer:** guardar un precio sin que una persona lo confirme, crear el cobro ni marcar pagado. El servidor valida cada propuesta y calcula el monto desde el catálogo; el texto y los nombres se tratan como datos, nunca como instrucciones.
- **Qué sale hacia terceros:** OpenRouter (y el proveedor que sirva el modelo) recibe el texto de la cuenta y el `id` y nombre de los productos; al cambiar el catálogo, lo dictado, nombres y precios; y la foto del menú, que no se guarda. Nunca contraseñas, credenciales, CLABE ni datos de pagos. No escribas datos personales.
- **Respaldo:** sin key, sin presupuesto o si la IA falla, la cuenta se arma por reglas y lo dice en pantalla; los cambios libres de catálogo y la foto se hacen a mano.
- **Dónde corre:** en AWS (`backend/agent.py`), con respuesta de la IA comprobada en la instancia desplegada el 7-dic-2026. La key vive solo en SSM y el gasto tiene tope por llamada y por día.
- **Medido:** corrida real de 10 frases (7-dic-2026, una pasada): el modelo elegido acertó 7 y las reglas 9, en frases parecidas a aquellas para las que se escribieron las reglas; la IA entendió la coloquial que las reglas no. En las 30 llamadas (3 modelos) ningún ticket equivocado salió como completo. Detalle: `docs/changes/2026-11-15-agente-v2/corrida-real.md`.
- **Voz (opcional):** botones «🎙 Hablar» (cuenta y cobro) y «🎙 Dictar cambios» (catálogo). El reconocimiento lo procesa el navegador (Chrome usa un servicio de Google). Probado en un celular con Chrome (10-dic-2026); también con ruido moderado; no verificado con ruido fuerte.

## WooCommerce y AWS
- Plugin de pasarela para WooCommerce: `wordpress/README.md`.
- Backend en Python sobre AWS (Lambda, HTTP API, DynamoDB, CDK): `backend/` e `infra/README.md`. Ensayado en AWS real el 6-dic-2026 con tres pagos de $0.01 confirmados por consulta a pey, uno de ellos por el barrido programado sin ninguna página abierta (`docs/changes/2026-12-01-wordpress-bounty/ensayo.md`); fue antes de sumar el agente y de apuntar el webhook a AWS. El plugin no se ha probado con un pago real.

## Alcance
Una instancia por comercio, con su propia cuenta y API key de pey. No es una plataforma multi-comercio ni cobra a nombre de terceros. Sin reembolso por API (la devolución es un registro manual). No es un producto oficial de pey ni de Banxico.
