# Ensayo H4 en AWS real (6 y 7-dic-2026)

Estado: **completo**, con una salvedad: el webhook repetido no se probó en AWS (no recibe webhooks hasta el cambio de autoridad, H6). Sin ID de cuenta, correo ni valores de SSM. Horas en CDMX.

## Comprobado

| Paso | Resultado | Evidencia |
|---|---|---|
| `cdk bootstrap` | CDKToolkit en `CREATE_COMPLETE` | consola/CLI |
| 4 SecureString en SSM (`pey-api-key`, `webhook-secret`, `pin`, `store-secret`) | existen; longitud y formato validados por Diego; Claude no leyó los valores | `describe-parameters` |
| `cdk diff` | stack nuevo: 15 recursos, solo altas; ningún `Resource: "*"` (el acceso a SSM queda acotado a `parameter/yacayo/*`) | salida mostrada a Diego antes del deploy |
| `cdk deploy` (aprobado por Diego) | stack `YaCayo` en `CREATE_COMPLETE`, 60 s | salida de `cdk deploy` |
| Presupuestos | 3 presupuestos con un suscriptor de correo cada uno (50 % real, 100 % pronóstico, 0,01 USD real) | `describe-budgets`, `describe-subscribers-for-notification` |
| Humo HTTP (solo lectura) | `GET /health` → 200 `{"ok": true, "app": "ya-cayo"}`; `GET /` → 200; `GET /api/orders` sin PIN → 401 | `curl` |
| Lectura de SSM y DynamoDB | el 401 exige cargar `pey-api-key`, `webhook-secret` y `pin` (obligatorios) y escribir el contador de PIN en DynamoDB; `store-secret` es opcional en el código y **no** queda acreditado por esa respuesta | `backend/router.py` y respuesta |
| Logs | sin errores ni `AccessDenied` en la primera hora | CloudWatch Logs |
| Modo de cobro | la Lambda no define `CHARGE_MODE`: todo cobro manual sale de $0,01 | configuración de la función |

## Salidas saneadas (6-dic-2026, observadas en la sesión; sin cuenta, correo ni valores)

`cdk deploy --parameters AlertEmail=<correo>` (CDK 2.1149.0, perfil `yacayo`):
```
✅  YaCayo
✨  Deployment time: 59.61s
Outputs: YaCayo.ApiUrl = https://<api-id>.execute-api.us-east-1.amazonaws.com/
```

`cdk diff` (stack nuevo, solo altas): `AWS::DynamoDB::Table`, `Logs::LogGroup`, `IAM::Role` ×2, `IAM::Policy` ×2, `Lambda::Function`, `Lambda::EventInvokeConfig`, `Lambda::Permission`, `ApiGatewayV2::Api/Integration/Route/Stage`, `Scheduler::Schedule`, `Budgets::Budget` (15). Permisos del rol de la Lambda: DynamoDB sobre la tabla y `ssm:GetParameter(s)` sobre `parameter/yacayo/*`; API Gateway y Scheduler pueden invocarla (el primero con `SourceArn` de la API, el segundo con `SourceAccount` y `SourceArn`).

Presupuestos (`describe-budgets` y `describe-notifications-for-budget`):
```
yacayo-monthly-1usd   1.0 USD MONTHLY   ACTUAL >50 %, FORECASTED >100 %
yacayo-stack-monthly  1.0 USD MONTHLY   ACTUAL >50 %, FORECASTED >100 %
yacayo-zero-spend     1.0 USD MONTHLY   ACTUAL >0.01 ABSOLUTE_VALUE
suscriptores: un EMAIL en cada uno (dirección omitida)
```

Humo HTTP (`curl`):
```
/health      -> 200 {"ok": true, "app": "ya-cayo"}
/            -> 200
/api/orders  -> 401 (sin PIN)
```

Función: `Environment.Variables` solo trae `TABLE_NAME` y `SSM_PREFIX=/yacayo/` (sin `CHARGE_MODE`). Logs de la primera hora: solo líneas `REPORT` (2–340 ms; arranque en frío 2,9 s), sin `ERROR`, `Traceback` ni `AccessDenied`.

Reporte de Banxico del intento 1 (campos): estado `Devuelto`, emisor BBVA México, receptor Santander, monto 0,01, liquidación 00:23:12–14, devolución 00:28:29–30. El PDF y la clave de rastreo no se versionan.

Lo observado sin salida conservada: `cdk bootstrap` en `CREATE_COMPLETE`; `describe-parameters` de los 4 SSM; el estado de la orden 1 en DynamoDB (`pending`, `txs` vacío, 1 centavo) y la consulta a pey con 0 transacciones para su QR.

## Intento 1 (orden 1): devuelto por el banco receptor

- Orden 1 creada 00:21:26, QR vence 00:27:26.
- Diego pagó $0,01 desde su banco a las 00:23; SPEI liquidó en Santander (cuenta de prueba de Adrian) a las 00:23:12–14 y **devolvió** a las 00:28:29–30 (reporte de estado de pago de Banxico: «Devuelto»; no es un CEP y no trae el motivo).
- Pey respondió HTTP 200 con 0 transacciones para el QR: nunca registró el pago.
- AWS dejó la orden en `pending`: no marcó pagado un pago que no existió.
- Causa de la devolución: **desconocida** (cuenta receptora o CoDi); no es de AWS ni de este código. La misma cuenta aceptó los pagos del intento 2.

## Intento 2: dos pagos de $0,01 (14:50 en adelante)

- Banco de Diego: confirma los 2 cargos, sin devolución.
- Pey, cuenta de prueba de Adrian, «Ver Transacciones» (solo pagos exitosos): 06/12/26 14:53 y 14:55, $0,01 cada uno.
- Caja de «Ya Cayó»: mostró «pagado» las dos veces (mensaje del servidor).

## Verificación con sesión de AWS renovada (6-dic-2026, tarde; solo lectura)

Salidas saneadas (sin cuenta, correo, claves ni identificadores de transacción):
```
orden 1  pending  1 centavo  creada 00:21:26  vence 00:27:26  txs 0
orden 2  paid     1 centavo  creada 14:52:45  vence 14:58:45  txs 1 (valid)
orden 3  paid     1 centavo  creada 14:54:35  vence 15:00:35  txs 1 (valid)
guardas: TX# = 2, DELIVERY# = 0
pey GET /transaction/codi/qr/<qr_id> (órdenes 2 y 3): 1 item cada una, status PAID, amount 0.01
orden 2: pago en pey 14:53:32, paid_at 14:53:32, confirmed_at 14:53:35 (3 s)
orden 3: pago en pey 14:55:07, paid_at 14:55:07, confirmed_at 14:55:08 (1 s)
POST /api/store sin firma -> 401 (con store-secret ausente sería 404)
Logs 14:00-16:00 CDMX: sin ERROR, Traceback ni AccessDenied
Billing después (captura de Diego, fuera del repo): costo acumulado 0,00 US$, 3 presupuestos OK, sin anomalías
```

- Cada pago se contó una sola vez: 2 pagos, 2 guardas `TX#`, 1 transacción por orden.
- La confirmación se registró 1–3 s después del pago, por polling y sin webhook. **La ruta concreta (lectura de la caja o del pagador, o una ejecución del barrido que coincidió) NO está verificada**: ambas usan la misma conciliación y `confirmed_at` no registra el origen. Para acreditar el barrido hace falta el pendiente «barrido sin página abierta».
- `store-secret` está cargado y legible por la Lambda.

## Entrega única y barrido sin página abierta (6-dic-2026, noche; solo lectura de Claude)

Entrega única (la primera entrega la hizo Diego en la caja; luego 3 repeticiones secuenciales de `POST /api/orders/2/deliver` con su PIN):
```
cada repetición -> {"ok": false, "order": {...}}   (salida truncada por Diego; el motivo no se vio)
orden 2: delivered, 1 transacción; guardas DELIVERY# = 1 (solo DELIVERY#2), TX# = 2
orden 3: paid (intacta). Logs sin ERROR, Traceback ni AccessDenied
```
La entrega concurrente se probó el 7-dic (abajo); el webhook repetido no aplica hasta el cambio de autoridad.

Barrido sin página abierta (orden 4; Diego cerró la caja antes de pagar):
```
21:32:53 orden 4 creada · 21:33:31 última invocación HTTP · 21:33:45 pago en pey (date_paid)
21:33:45-21:38:12 cero invocaciones de la Lambda
21:38:12-13 única invocación (barrido programado, rate(5 minutes)) · confirmed_at 21:38:12
orden 4: paid, 1 transacción; TX# = 3 (un guarda por pago), DELIVERY# = 1
```
- Acreditado: el barrido confirma solo, 4 min 27 s después del pago, sin ninguna lectura de por medio.
- Observación: la notificación del banco llegó a las 21:37 aunque pey registró el pago a las 21:33:45 (retraso de la app del banco).

## Prueba de humo, entrega concurrente, ráfaga y rollback (7-dic-2026)

Los scripts de entrega y ráfaga los corrió Diego con su PIN (capturas fuera del repo); las lecturas de AWS son de Claude.

Humo contra el stage (`sh scripts/py-test.sh --smoke <url>`):
```
/health -> 200
/ -> 200
/api/orders -> 401
smoke: ok
```

Entrega concurrente (dos `POST /api/orders/3/deliver` simultáneos):
```
HTTP 200 ok= True  status= delivered
HTTP 200 ok= False status= delivered
DynamoDB: orden 3 delivered; guarda DELIVERY#3 única; TX# = 3 sin cambios; orden 4 sigue paid
```

Ráfaga (4 creaciones manuales simultáneas de $0,01, caja y páginas de pago cerradas):
```
inicio 09:58:08 · fin 09:58:17
HTTP 201 id=5 pending · HTTP 201 id=6 pending · HTTP 201 id=8 pending
HTTP 409 máximo 3 cobros vivos
WriteThrottleEvents / ReadThrottleEvents: sin datos (cero eventos); series ThrottledRequests: 0
ConsumedWriteCapacityUnits del minuto 09:58: 85 · lecturas: 24,5 (primera lectura, puede estar incompleta)
Logs de los 30 min previos: sin ERROR, Traceback, AccessDenied, Throttl, ProvisionedThroughput ni timeouts
```
- La orden 7 no se guardó (probablemente el contador lo consumió la petición rechazada; no verificado).
- Latencia: hubo invocaciones de hasta 8,7 s (límite de la Lambda: 28 s). Causa no verificada.
- Acredita una ráfaga de 4, no cargas mayores. Los 3 QR no se pagan y vencen solos.

Rollback del despliegue aislado (aprobado por Diego, dos `cdk deploy`):
```
cdk diff previo: There were no differences
cdk diff con la sonda: [~] AWS::Lambda::Function Router · Environment.Variables [+] ROLLBACK_PROBE (nada más)
deploy 1 (sonda): ✅ 17,84 s · variables ROLLBACK_PROBE, TABLE_NAME, SSM_PREFIX · smoke: ok (10:01)
deploy 2 (código restaurado): ✅ 17,93 s · variables TABLE_NAME, SSM_PREFIX · UPDATE_COMPLETE · smoke: ok (10:02)
cdk diff final: There were no differences
órdenes y guardas DELIVERY# antes y después: idénticas
```
- Reversa de configuración y código del stack, no de datos (eso es H6).

## Pendiente

- [x] Rollback del despliegue aislado.
- [x] Ráfaga de creaciones sin throttling en AWS real.
- [x] Entrega concurrente en AWS real.
- [x] Prueba de humo del plan (`py-test.sh --smoke`).
- [x] Billing posterior a la ráfaga y al rollback (abajo).

## Billing al cierre (7-dic-2026, capturas de Diego fuera del repo, recibidas antes de las 10:17)

```
costo acumulado mensual 0,00 US$ · previsto: datos no disponibles
yacayo-monthly-1usd, yacayo-stack-monthly, yacayo-zero-spend: 1,00 US$ de presupuesto, 0,00 US$ de importe, en buen estado
anomalías de costos: ninguna detectada (1 monitor)
```
- Billing puede tardar hasta 24 h en reflejar el uso: esto no es el costo definitivo de la ráfaga ni de los deploys.

## Notas

- #20 (plugin de tienda: intentos anteriores al renovar el QR) no interviene en esta prueba, que usa la caja y no la tienda.
- Billing «antes»: $0,00 y 2 presupuestos sanos (captura de Diego, fuera del repo).
