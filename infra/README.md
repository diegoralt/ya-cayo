# Infraestructura AWS

CDK en Python. Sirve `https://pey.drkingsia.com` (una sola instancia, con IA). Planes: `docs/changes/2026-12-07-all-on-aws/plan.md` (dominio y corte) y `docs/changes/2026-12-01-wordpress-bounty/plan.md`. Nada de esto se despliega sin aprobación de Diego.

## Comandos (desde la raíz)
- `sh scripts/py-test.sh`: pruebas de los candados de costo (`infra/tests/`) y `cdk synth`. No necesita cuenta de AWS.
- `node --test` cubre las páginas y los scripts; los contratos HTTP de `test/contracts/http.json` los corre `backend/tests/test_contracts.py`.
- Despliegue (con aprobación en cada paso): `cd infra && npx aws-cdk@2.1149.0 bootstrap --profile yacayo` (una vez) y luego `diff` y `deploy`. La primera vez con dominio pide `HolderName` (titular que ve el pagador) y `CertificateArn`; ninguno se guarda en el repo ni en el historial del shell:
  `read -rs 'HOLDER?Titular: '; read -r 'CERT?ARN del certificado: '; npx aws-cdk@2.1149.0 deploy --profile yacayo --parameters AlertEmail=<correo> --parameters "HolderName=$HOLDER" --parameters "CertificateArn=$CERT"; unset HOLDER CERT` (sintaxis de zsh). Los deploys siguientes reutilizan los valores anteriores.

## Dominio y corte
El certificado ACM público que cubre `pey.drkingsia.com` (en `us-east-1`; la instancia actual usa `*.drkingsia.com`) y el DNS en Cloudflare («DNS only») se crean fuera del stack; la salida `CnameTarget` es el destino del CNAME. La URL de `execute-api` (`ApiUrl`) sigue activa para el plugin y la reversa. El corte desde Vercel (drenaje con `drain.sql`, cambio de CNAME, humo, pago real y reversa) está en «Compuerta del corte» de `docs/changes/2026-12-07-all-on-aws/plan.md`.

## Parámetros (los crea Diego antes del deploy, fuera del repo)
Otros negocios: `scripts/merchant.py add <id> <correo>` pide y guarda `/yacayo/merchants/<id>/{pey-api-key,webhook-secret,holder}` (si falta uno, ese negocio no opera) y muestra su URL de webhook, `https://pey.drkingsia.com/webhook/<id>`.

SecureString con la clave `aws/ssm`, uno por valor: `pey-api-key`, `webhook-secret` (el secreto del webhook del portal de pey, cuya URL es `https://pey.drkingsia.com/webhook`), `pin` y `store-secret` (secreto propio de la tienda WooCommerce, `whsec_` + 32 bytes en base64; nunca el del webhook de pey; el mismo valor va en los ajustes del plugin, ver `wordpress/README.md`). Ejemplo, sin dejar el valor en el historial: `read -rs v && aws ssm put-parameter --profile yacayo --type SecureString --name /yacayo/pin --value "$v"; unset v`. `store-secret` es opcional (sin él solo `/api/store` da 404). `openrouter-api-key` también es opcional (sin él `/api/agent` responde por reglas); antes de crearlo, fija un límite de gasto en la propia key en OpenRouter: es la única cota dura, y si la usas en otro sitio, ese gasto se suma. Sin los otros tres `/health` responde, el resto da 500 y el barrido falla (se ve en sus logs). `CHARGE_MODE` no se define: la Lambda cobra $0.01 (modo `test`).

Entrada a la caja: Cognito (user pool del stack, sin autoalta; managed login en español, plan ESSENTIALS, con código + PKCE, solo desde `https://pey.drkingsia.com/`). `/api/*` de caja exige el JWT y que el usuario tenga negocio en la tabla (`USER#<sub>` y `MERCHANT#<id>`); sin eso, 403. El parámetro `pin` ya no abre nada: se conserva para volver a `114e64f`. Esa asociación la crea `scripts/merchant.py` (perfil `yacayo`, escribe en producción); justo después de desplegar:
  `infra/.venv/bin/python scripts/merchant.py add - <correo>` (el negocio actual; `add <id> <correo>` para otro, que pide sus credenciales sin eco; `resend <correo>`; `off <id>`).

## Inventario y costo estimado
Cuenta en plan PAID sin créditos: solo cuentan los límites siempre gratuitos. Uso esperado del hackatón: cientos a pocos miles de llamadas al mes.

| Recurso | Uso esperado | Límite gratuito | Estimado/mes |
|---|---|---|---|
| Lambda `Router` (256 MB, arm64, 28 s; API y barrido) | < 10 mil llamadas + 8,640 barridos | 1 M invocaciones y 400 mil GB-s (siempre) | $0 |
| EventBridge Scheduler `Sweep` (cada 5 min, sin reintentos: ni del Scheduler ni de la invocación asíncrona de Lambda) | 8,640 invocaciones | 14 M invocaciones (siempre) | $0 |
| HTTP API (stage `$default`, 2 req/s, ráfaga 10; `POST /webhook` y `POST /webhook/{merchant}`, 1 req/s y ráfaga 5 cada una) | < 10 mil llamadas | sin capa siempre gratuita: $1 por millón | < $0.01 |
| DynamoDB `Table` (aprovisionada 10 RCU/10 WCU fijas, TTL) | < 10 mil lecturas/escrituras | 25 RCU, 25 WCU y 25 GB por cuenta (siempre; bajo demanda no tendría capa gratuita) | $0 |
| CloudWatch Logs (7 días) | MB | 5 GB (siempre) | $0 |
| KMS, clave administrada `aws/ssm` (un `Decrypt` por parámetro leído en cada arranque en frío) | peor caso ≈ 35 mil (un arranque en frío por barrido × 4 parámetros); la key de IA se lee solo desde las dos rutas del agente en la caja, cada 5 min por instancia (≈ 9 mil/mes con una caja abierta todo el mes) | 20 mil solicitudes/mes (siempre) | < $0.05 ($0.03 por 10 mil) |
| SSM Parameter Store estándar (`/yacayo/pey-api-key`, `/yacayo/webhook-secret`, `/yacayo/pin`, `/yacayo/store-secret`, `/yacayo/openrouter-api-key`) | 5 SecureString, clave `aws/ssm` | gratis | $0 |
| OpenRouter (fuera de AWS; no lo ven los presupuestos de AWS) | hasta 500 capturas/día | presupuesto del servidor (captura y cambios de catálogo por voz): 200 µUSD reservados por llamada, 100000 por 24 h; foto del menú (`google/gemini-2.5-flash-lite`): aparte, 3000 por foto y 100000 por 24 h | ≤ $6.00 (≤ $0.20/día) |
| Dominio propio de HTTP API y certificado ACM público | 1 de cada uno | sin cargo | $0 |
| AWS Budgets `yacayo-stack-monthly` | 1 presupuesto sin acciones | gratis | $0 |
| Bucket S3 y rol del bootstrap de CDK | KB de assets | sin capa siempre gratuita | < $0.01 |

| Transferencia saliente (respuestas de la API) | < 1 GB | 100 GB/mes compartidos por toda la cuenta (siempre) | $0 |

**Peor caso por abuso:** el throttling acota la API a 2 req/s ≈ 5.2 M llamadas/mes. HTTP API cobra cada llamada en bloques de 512 KB de cuerpo y acepta hasta 10 MB, y el tope de 64 KiB (`MAX_BODY` en `backend/router.py`; 480 KB solo en `POST /api/catalog/photo`, tras validar la sesión) lo aplica la Lambda, **después** de que API Gateway ya contó la llamada: un anónimo que mande cuerpos de 10 MB a `POST /webhook` suma 20 bloques por llamada, 2 × 2,592,000 s × 20 ≈ 104 M bloques ≈ $104/mes de API Gateway (con cuerpos de 4 MiB, ≈ $41; con cuerpos pequeños, ≈ $5.2), más ≈ $0.84 de invocaciones de Lambda por encima del millón gratuito. HTTP API no permite rechazar un cuerpo grande antes del punto facturable (solo WAF delante, con CloudFront o una REST API, ≥ $6/mes fijos): **riesgo residual aceptado por Diego el 2026-12-05**, acotado por las alertas de presupuesto y el corte manual de abajo (`backend/tests/test_capacity.py` recalcula esta cifra desde `infra/stack.py`). **Rutas del webhook (auditoría del 2026-12-11):** `POST /webhook` y `POST /webhook/{merchant}` tienen cada una su propio cubo de 1 req/s (ráfaga 5), para que el tráfico anónimo sobre `$default` no deje sin servicio el webhook de pey. Suman hasta 2 req/s más al abuso con cuerpos grandes: el peor caso pasa de ≈ $104 a ≈ $208/mes de API Gateway. **Pendiente de aprobación de Diego junto con el `cdk diff`; no se despliega sin ella.** Transferencia: la respuesta pública más grande es `GET /` (la caja, 56,827 B sin comprimir); la Lambda sirve las tres páginas siempre en gzip (18,148 B la caja, 4,587 B `pay`, 3,989 B `voice.js`; `backend/router.py`, sin depender del `Accept-Encoding` del cliente), así que 5.2 M × ~18.5 KB con cabeceras ≈ 96 GB/mes, apenas dentro de los 100 GB gratuitos si la cuenta no transfiere nada más (sin gzip serían ≈ 297 GB, ≈ $18 de excedente a $0.09/GB). Si esos 100 GB ya estuvieran consumidos, el tope sería ≈ $8.70 adicionales. Proyección, no facturación observada. Los presupuestos de la cuenta (`yacayo-zero-spend`, `yacayo-monthly-1usd`) y el del stack avisan mucho antes.

Excluido a propósito (cobra): NAT Gateway, Lambda en VPC, Secrets Manager, llaves KMS propias, réplicas de DynamoDB, concurrencia reservada (la cuenta solo admite 10 ejecuciones simultáneas). `infra/tests/test_stack.py` falla si aparecen o si falta un candado.

## Si llega una alerta de presupuesto
1. Revisa en Billing → Cost Explorer qué servicio cobra. Si es API Gateway con pocas llamadas y mucho cobro, son cuerpos grandes (abuso del peor caso): corta de inmediato (paso 2).
2. Corta el tráfico sin perder datos: pon el throttling del stage en 0 (`THROTTLE` en `stack.py` y `deploy`: los cubos del webhook se derivan de él y también quedan en 0) o desde consola, API Gateway → la API → Throttling (la cuenta del stage **y** las dos rutas del webhook en «Route settings»). El barrido no pasa por la API: desactívalo en EventBridge Scheduler → `Sweep` → Disable.
3. Si el cobro sigue: `cd infra && npx aws-cdk@2.1149.0 destroy --profile yacayo`. La tabla DynamoDB se conserva (`RETAIN`). Su capacidad aprovisionada (10/10) se cobra por hora aunque no tenga tráfico; sale en $0 solo mientras la cuenta no pase de 25 RCU/25 WCU. Cada `deploy` tras un `destroy` crea **otra** tabla de 10/10: la tercera ya se cobra. Antes de volver a desplegar, borra la conservada (la tabla tiene protección contra borrado: primero `aws dynamodb update-table --profile yacayo --table-name <nombre> --no-deletion-protection-enabled`, y luego `aws dynamodb delete-table --profile yacayo --table-name <nombre>`, tras respaldar lo que haga falta) o bájala a 1/1; bórrala también cuando sus datos ya no hagan falta.
4. Al terminar el bounty: `destroy`, borrar la tabla y el stack `CDKToolkit` del bootstrap (y su bucket S3).

## Límites conocidos tras la auditoría del 2026-12-11
- **Credenciales rotadas:** la Lambda relee SSM del negocio principal cada 5 min (`MERCHANT_TTL_S`), igual que los demás negocios: una clave o secreto rotado surte efecto en ≤ 5 min, sin reciclar la Lambda. Si SSM falla, sigue sirviendo con las anteriores y reintenta a los 60 s (solo se registra el tipo de error). Cada lectura tiene tope de 2 s (3 lecturas ≤ 6 s). Costo: ≈ 3 lecturas SSM/KMS por instancia cada 5 min (≈ $0.05/mes sobre el peor caso de la tabla).
- **Recuperación de la tabla:** punto en el tiempo (35 días) y protección contra borrado. `cdk destroy` la sigue conservando (`RETAIN`).
- **`/api/day`:** cacheado 30 s e invalidado por cada escritura de la caja. Una lectura en frío recorre todos los registros de efectivo y transferencia de la tabla (no solo los del día); aceptado con un solo comercio.
- **Negocio apagado** (`merchant.py off`): su caja deja de entrar y el barrido ya no lo recorre. Sus QR ya emitidos se siguen pagando y los lee el pagador o el webhook; un pago con webhook perdido y pagador ausente quedaría sin conciliar hasta reactivarlo.
- **CSP:** las páginas llevan sus scripts en línea (`'unsafe-inline'`); quitarlo exige reescribirlas con nonces. HSTS sin `includeSubDomains` (el dominio padre aloja otros sitios). La sesión del cajero dura 12 h y no se puede cortar a un solo usuario salvo borrando su `USER#<sub>`.
