Implementó: claude · Revisó: codex · gpt-6/high
Fecha: 2026-12-07
Hash revisado: b2dbbae8cd42108ec928de0d1b0f6e2a5792b52a
Base: 02e132bc4b59a539706a0b4c9f238a97570f01c4
Destino: main
esfuerzo: high · P0/P1/P2: 0/0/0

Entradas comprobadas con `git hash-object`: `intent.md` = `cc2e022e02a182754788a35c449f1049a18522f3`; `plan.md` = `09ddda7084e53bec1053bcf3f41cd97668b49548`. HEAD coincide con el SHA solicitado. Revisión del diff comprometido `base...HEAD`.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, el intent y el plan del cambio; secciones «Revisión cruzada» y «Modelo y esfuerzo» del flujo global y regla de contenido no confiable. Se aplicó el modelo de amenaza de `docs/changes/2026-12-07-all-on-aws/intent.md:26` y la skill `aws-cdk`.

## Veredicto

Sin hallazgos P0/P1/P2 en el alcance del PR 1; el corte y el retiro posterior siguen sujetos a sus compuertas manuales.

## Bloqueantes

Ninguno identificado.

La síntesis conserva los recursos existentes y añade el dominio regional y su mapeo a `$default`, sin prefijo de ruta; `ApiUrl` conserva el endpoint de `execute-api` (`infra/stack.py:83`, `infra/stack.py:115`). El titular llega por parámetro sin valor predeterminado y con `NoEcho` (`infra/stack.py:42`, `infra/stack.py:74`). La configuración concuerda con los requisitos documentados de [dominios regionales de API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-regional-api-custom-domain-create.html).

Comprobado en scratch aislado: Postgres con las migraciones; 159 pruebas de Node; 12 pruebas de infraestructura y síntesis CDK; prueba PHP del plugin y 93 pruebas del backend Python. Se usaron contenedores y puertos propios, dependencias instaladas y cachés dentro del scratch.

También ejecuté `drain.sql` con 23 órdenes: detectó una pagada fuera de las últimas 20, un cobro vivo y una conciliación pendiente (`docs/changes/2026-12-07-all-on-aws/drain.sql:3`). Una prueba adicional confirmó que `REVOKE INSERT` impide emitir otro QR y devuelve 502, mientras siguen funcionando conciliación y entrega (`docs/changes/2026-12-07-all-on-aws/plan.md:20`).

## Debería

Ningún hallazgo P2 identificado.

## NO VERIFICADO

- ACM emitido, DNS, valores de SSM, titular real, rotación del PIN, cambios en producción y humo sobre el dominio. No se consultó ni modificó producción.
- Ensayo temporal en Vercel, drenaje real y reversa operativa (`docs/changes/2026-12-07-all-on-aws/plan.md:19`, `docs/changes/2026-12-07-all-on-aws/plan.md:26`).
- Pago real y evento firmado procesado en DynamoDB: siguen pendientes del paso 7; las pruebas locales no sustituyen esa evidencia (`docs/changes/2026-12-07-all-on-aws/plan.md:23`).
- Barrido completo de secretos contra valores reales e historial: requiere leer `.env`, prohibido en esta sesión. No se leyó ese archivo.
- Retiro de Node y pausa de Vercel/Supabase: corresponden al PR 2, fuera del diff actual (`docs/changes/2026-12-07-all-on-aws/plan.md:28`).
