# Ya Cayó

Caja de mostrador que cobra con CoDi mediante la API de pey y solo da por pagado lo que el servidor confirma (webhook firmado o consulta a pey). Una entrega por cobro; ninguna captura de pantalla cuenta como pago.

- **En vivo:** https://pey.drkingsia.com (AWS, con agente de captura con IA). El PIN de la caja va en el formulario de entrega.
- **Prueba en 1 minuto:** abre la URL → escribe el PIN → en «Agente de captura» escribe «dos cafés y un pan» → **Proponer cobro** → **Cobrar con CoDi** (cobra $0.01; el total de lista es ilustrativo). Pasos completos y casos a revisar: [Cómo probar](#cómo-probar-para-el-jurado).
- **Si la URL no responde:** vuelve a intentar en unos minutos, o corre una instancia local con [Ejecutar en local](#ejecutar-en-local).
- **Descripción e instrucciones de prueba:** `docs/entrega/`. Pruebas automáticas: `node --test`.

## Cómo probar (para el jurado)
Una sola instancia, en AWS: https://pey.drkingsia.com, con el PIN del formulario de entrega. Confirma con el webhook firmado de pey y, de respaldo, consultando a pey (al consultar y con un barrido cada 5 min).

Sin celular con CoDi puedes recorrer los pasos 1 a 3 y ver el video; el pago real cuesta $0.01 MXN.

1. Abre la URL en un celular o tablet y escribe el PIN: verás la **caja**.
2. En «Agente de captura» escribe «dos cafés y un pan» y pulsa **Proponer cobro** (lo arma el agente con IA y el rótulo dice «IA: OpenRouter · modelo»; si la IA no responde, dice «por reglas, sin IA»). Ajusta cantidades si quieres; si hay dudas, **Cobrar** queda bloqueado hasta **Confirmar ticket**. El total de lista es ilustrativo y se cobra $0.01. Pulsa **Cobrar con CoDi**.
3. Aparece el QR con cuenta regresiva de 6 minutos y el estado «Esperando confirmación». **Entregar** sigue desactivado: una captura de pantalla no cuenta como pago.
4. Abre el **enlace del pagador** (bajo el QR) o escanea el QR con la app de tu banco con CoDi activo y paga $0.01.
5. En unos segundos la caja muestra el sello **«Ya cayó»**, suena una alerta de voz y se habilita **Entregar**. La página del pagador dice «Pagaste».
6. Pulsa **Entregar**: el contador queda en 1 y no se puede repetir.
7. En **Métricas** ves tiempo de cobro, latencia de confirmación y entregas por orden (máx. 1).

**Casos que puedes revisar:** un QR sin pagar pasa a «Vencido» a los 6 minutos, sin entrega; «Paga con tarjeta o efectivo» solo registra la elección y no cobra; un monto mayor a $50 o un 4.º cobro vivo se rechazan con mensaje.

**Probado con pago real:** $0.01 confirmado por el webhook firmado en la instancia anterior en Vercel, con entrega única y reenvío del mismo `webhook-id` sin duplicar (18-nov-2026), y confirmado por consulta a pey en AWS (6-dic-2026). **No se probó con pago real:** el webhook en AWS (pendiente tras mover el dominio), pago tardío, duplicado y consulta fallida; estos tres están cubiertos por pruebas automáticas con un pey simulado. Si el webhook no llega, confirman la consulta a pey y el barrido (ventana de 30 min).

**Si algo falla:** recarga la caja; si el PIN se rechaza con «Demasiados intentos», espera un minuto. Para correrlo en local: `.env.example` → `.env`, `npm install && npm start`.

## Ejecutar en local
Requiere Node ≥ 24 y un Postgres (por ejemplo, un proyecto de Supabase). `cp .env.example .env`, completa las variables, aplica `supabase/migrations/` y corre `npm install && npm start` (escucha en `http://localhost:8787`). Pruebas: `sh scripts/pg-test.sh` (Postgres desechable en Docker) y luego `node --test` (usan un pey simulado, sin red ni credenciales de pey).

| Variable | Obligatoria | Qué es |
|---|---|---|
| `PEY_API_KEY` | sí | API key de **tu** cuenta de pey (portal → Desarrollador). Va como `Bearer` a `https://api.pey.mx`. |
| `PEY_WEBHOOK_SECRET` | sí | Secreto de firma del webhook que muestra el portal al crear el webhook (rotable). |
| `DEMO_PIN` | sí | PIN para entrar a la caja; elige el tuyo en tu instancia. |
| `HOLDER_NAME` | no | Nombre del titular de la cuenta que cobra; se muestra al pagador. |
| `DATABASE_URL` | sí | Conexión a Postgres con un rol **no administrador** (en Supabase, el pooler de **sesión**, puerto 5432; el transaccional 6543 cuelga a postgres.js). TLS obligatorio salvo en localhost. |
| `PORT` | no | Puerto del servidor local (default `8787`; no aplica en Vercel). |
| `CARD_FEE_RATE` | no | Supuesto de comisión de tarjeta para la recomendación de bono (default `0.03`). |
| `CHARGE_MODE` | no | `test` (default: cobra $0.01 y el total de lista es ilustrativo) o `live` (cobra el total, máx. $50). |
| `OPENROUTER_API_KEY`, `AGENT_MODEL`, `AGENT_DAILY_BUDGET_MICROUSD`, `AGENT_MAX_CALL_MICROUSD` | no | Agente con IA. Sin las cuatro, la captura es por reglas, sin IA. Pon también un límite de gasto en la propia key. En AWS la key va en SSM (`infra/README.md`). |

Nunca subas `.env`: está ignorado por git. Cada comercio usa su propia cuenta y API key.

### Configurar pey y CoDi
1. **Cuenta y API key:** regístrate en pey.build/signup, entra a portal.mipey.mx → Perfil → Finanzas y da de alta una cuenta de cobro de tipo `codi`; luego Desarrollador → API key.
2. **CLABE en CoDi:** el alta de una CLABE propia (`POST /bank-account`) pasa por Banxico y puede tardar **hasta 5 días hábiles**; `codiStatus` va de `PENDING` a `ACTIVE`. Empieza antes de necesitarla.
3. **Webhook:** en Desarrollador registra `https://<tu-dominio>/webhook` (HTTPS público; en local usa un túnel). **Una API key admite un solo webhook.** La firma es Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`) y el evento que usa la app es `codi.qr.payment_received`. Copia el secreto a `PEY_WEBHOOK_SECRET`.
4. **Si usas Cloudflare** delante del dominio: Bot Fight Mode (plan gratuito) desafía el POST de pey con un 403 y no se puede excluir con reglas. Deja el registro DNS sin proxy o usa otro host. Mientras el webhook no llegue, la conciliación al consultar confirma igual.
5. **Probar con dinero real:** paga **$0.01** desde la app de un banco con CoDi activo, distinto del banco que cobra. Las reglas de pey que la app respeta: QR de monto fijo con expiración mínima de 360 s, `amount: 0` solo en QR abiertos (nunca en precio cerrado), un cobro vivo por orden (no hay cancelación) y sin reembolso por API.
6. **Qué no publicar:** CLABE ni `trackingKey` (vienen en el payload del webhook), API key, secreto del webhook.

Detalle verificado de la API y de los términos de pey: `docs/contexto.md`.

### Despliegue (AWS)
Lambda, HTTP API y DynamoDB con CDK, con el dominio propio en API Gateway y el DNS **sin proxy** (DNS only): `infra/README.md`.

## Agente de captura con IA
La IA hace la captura del mostrador (autonomía del comercio: menos tecleo y menos montos a mano); el cajero y el servidor conservan cada decisión de dinero (control: precios del catálogo del servidor, confirmación humana, topes, pago solo confirmado por el servidor). Cubre solo los cobros CoDi iniciados en Ya Cayó; efectivo, tarjeta y transferencia siguen como hoy. La IA nunca cobra ni marca pagado o entregado.

- **Qué hace:** de un texto como «dos cafés y un pan» propone productos y cantidades del catálogo del servidor. Modelo: `mistralai/mistral-nemo` vía OpenRouter.
- **Qué no puede hacer:** poner precios, crear el cobro, marcar pagado ni entregar. El servidor valida la propuesta y calcula el monto desde el catálogo; el texto y los nombres se tratan como datos, nunca como instrucciones.
- **Qué sale hacia terceros:** OpenRouter (y el proveedor que sirva el modelo) recibe el texto de captura y el `id` y nombre de los productos. Nunca PIN, credenciales, CLABE ni datos de pagos. No escribas datos personales.
- **Respaldo:** sin key, sin presupuesto o si la IA falla, la caja propone por reglas y lo dice en pantalla.
- **Dónde corre:** en AWS (`backend/agent.py`), con respuesta de la IA comprobada en la instancia desplegada el 7-dic-2026. La key vive solo en SSM y el gasto tiene tope por llamada y por día.
- **Medido:** corrida real de 10 frases (7-dic-2026, una pasada): el modelo elegido acertó 7 y las reglas 9, en frases parecidas a aquellas para las que se escribieron las reglas; la IA entendió la coloquial que las reglas no. En las 30 llamadas (3 modelos) ningún ticket equivocado salió como completo. Detalle: `docs/changes/2026-11-15-agente-v2/corrida-real.md`.
- **Voz (opcional):** botón «🎙 Hablar» para dictar y confirmar el cobro hablando. El reconocimiento lo procesa el navegador (Chrome usa un servicio de Google). Probado solo con voz simulada, no con micrófono real.

## WooCommerce y AWS
- Plugin de pasarela para WooCommerce: `wordpress/README.md`.
- Backend en Python sobre AWS (Lambda, HTTP API, DynamoDB, CDK): `backend/` e `infra/README.md`. Ensayado en AWS real el 6-dic-2026 con tres pagos de $0.01 confirmados por consulta a pey, uno de ellos por el barrido programado sin ninguna página abierta (`docs/changes/2026-12-01-wordpress-bounty/ensayo.md`); fue antes de sumar el agente y de apuntar el webhook a AWS. El plugin no se ha probado con un pago real.

## Alcance
Una instancia por comercio, con su propia cuenta y API key de pey. No es una plataforma multi-comercio ni cobra a nombre de terceros. Sin reembolso por API (la devolución es un registro manual). No es un producto oficial de pey ni de Banxico.
