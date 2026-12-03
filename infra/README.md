# Infraestructura AWS (bounty WordPress)

CDK en Python. Plan: `docs/changes/2026-12-01-wordpress-bounty/plan.md`. Nada de esto se despliega sin aprobación de Diego.

## Comandos (desde la raíz)
- `sh scripts/py-test.sh`: pruebas de los candados de costo (`infra/tests/`) y `cdk synth`. No necesita cuenta de AWS.
- `node --test` sigue cubriendo el servicio actual (Vercel/Postgres) y los contratos HTTP de `test/contracts/http.json`.
- Despliegue (H4, con aprobación en cada paso): `cd infra && npx aws-cdk@2.1149.0 bootstrap --profile yacayo` y `npx aws-cdk@2.1149.0 deploy --profile yacayo --parameters AlertEmail=<correo>`. El correo no se guarda en el repo.

## Inventario y costo estimado
Cuenta en plan PAID sin créditos: solo cuentan los límites siempre gratuitos. Uso esperado del hackatón: cientos a pocos miles de llamadas al mes.

| Recurso | Uso esperado | Límite gratuito | Estimado/mes |
|---|---|---|---|
| Lambda `Health` (128 MB, arm64) | < 10 mil invocaciones | 1 M invocaciones y 400 mil GB-s (siempre) | $0 |
| HTTP API (stage `$default`, 2 req/s, ráfaga 5) | < 10 mil llamadas | sin capa siempre gratuita: $1 por millón | < $0.01 |
| DynamoDB `Table` (bajo demanda, TTL) | < 10 mil lecturas/escrituras | solo 25 GB de almacenamiento; las peticiones bajo demanda **no** tienen capa gratuita (sí la tiene la capacidad aprovisionada: 25 WCU/25 RCU) | < $0.01 (decisión abierta: aprovisionada = $0) |
| CloudWatch Logs (7 días) | MB | 5 GB (siempre) | $0 |
| SSM Parameter Store estándar (`/yacayo/*`) | 2–3 parámetros, clave `aws/ssm` | gratis | $0 |
| AWS Budgets `yacayo-stack-monthly` | 1 presupuesto sin acciones | gratis | $0 |
| Bucket S3 y rol del bootstrap de CDK | KB de assets | sin capa siempre gratuita | < $0.01 |

**Peor caso por abuso:** el throttling acota la API a 2 req/s ≈ 5.2 M llamadas/mes ≈ $5.2 de API Gateway más Lambda por encima del millón gratuito. Los presupuestos de la cuenta (`yacayo-zero-spend`, `yacayo-monthly-1usd`) y el del stack avisan mucho antes.

Excluido a propósito (cobra): NAT Gateway, Lambda en VPC, Secrets Manager, llaves KMS propias, réplicas de DynamoDB, concurrencia reservada (la cuenta solo admite 10 ejecuciones simultáneas). `infra/tests/test_stack.py` falla si aparecen o si falta un candado.

## Si llega una alerta de presupuesto
1. Revisa en Billing → Cost Explorer qué servicio cobra.
2. Corta el tráfico sin perder datos: pon el throttling del stage en 0 (`THROTTLE` en `stack.py` y `deploy`) o desde consola, API Gateway → la API → Throttling.
3. Si el cobro sigue: `cd infra && npx aws-cdk@2.1149.0 destroy --profile yacayo`. La tabla DynamoDB se conserva (`RETAIN`, sin costo sin tráfico); bórrala a mano solo cuando sus datos ya no hagan falta.
4. Al terminar el bounty: `destroy`, borrar la tabla y el stack `CDKToolkit` del bootstrap (y su bucket S3).
