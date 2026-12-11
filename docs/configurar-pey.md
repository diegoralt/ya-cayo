# Conectar tu cuenta de pey
1. **Cuenta y API key:** regístrate en pey.build/signup, entra a portal.mipey.mx → Perfil → Finanzas y da de alta una cuenta de cobro de tipo `codi`; luego Desarrollador → API key.
2. **CLABE en CoDi:** el alta de una CLABE propia (`POST /bank-account`) pasa por Banxico y puede tardar **hasta 5 días hábiles**; `codiStatus` va de `PENDING` a `ACTIVE`. Empieza antes de necesitarla.
3. **Webhook:** en Desarrollador registra `https://<tu-dominio>/webhook` (HTTPS público). **Una API key admite un solo webhook.** La firma es Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`) y el evento que usa la app es `codi.qr.payment_received`. Guarda el secreto en SSM (`/yacayo/webhook-secret`).
4. **Si usas Cloudflare** delante del dominio: Bot Fight Mode (plan gratuito) desafía el POST de pey con un 403 y no se puede excluir con reglas. Deja el registro DNS sin proxy o usa otro host. Mientras el webhook no llegue, la conciliación al consultar confirma igual.
5. **Probar con dinero real:** paga **$0.01** desde la app de un banco con CoDi activo, distinto del banco que cobra. Las reglas de pey que la app respeta: QR de monto fijo con expiración mínima de 360 s, `amount: 0` solo en QR abiertos (nunca en precio cerrado), un cobro vivo por orden (no hay cancelación) y sin reembolso por API.
6. **Qué no publicar:** CLABE ni `trackingKey` (vienen en el payload del webhook), API key, secreto del webhook.

Detalle verificado de la API y de los términos de pey: `docs/contexto.md`.

## Parámetros en AWS (SSM, SecureString)
Los creas tú antes de desplegar; ningún valor va al repo ni al código del navegador. Cómo crearlos sin dejarlos en el historial del shell: `../infra/README.md`.

| Nombre | Qué es | ¿Obligatorio? |
|---|---|---|
| `/yacayo/pey-api-key` | API key de pey (paso 1) | Sí |
| `/yacayo/webhook-secret` | Secreto del webhook (paso 3) | Sí |
| `/yacayo/pin` | Ya no abre la caja (entra con correo y contraseña, `infra/README.md`); solo sirve para volver a la versión con PIN | Sí |
| `/yacayo/openrouter-api-key` | IA de la cuenta, el catálogo y la foto; ponle antes un límite de gasto en OpenRouter | No |
| `/yacayo/store-secret` | Secreto propio de la tienda WooCommerce | No |
