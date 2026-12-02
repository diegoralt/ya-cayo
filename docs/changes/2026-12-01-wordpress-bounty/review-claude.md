# Revisión fase 1 · informe de quien implementa

Implementó: claude · Revisó: codex · claude-sonnet-5-5 (esfuerzo por defecto) · 2026-12-01
Hash revisado: 9a1f5416bdce2f224c561fd8daa40ed9fa20f758
esfuerzo: medium · P0/P1/P2: 1/3/2

## Veredicto
El intent es ejecutable como migración por etapas, pero el criterio de «terminado» del reto de WordPress sigue sin existir: sin el enunciado no se puede saber qué se entrega encima de la migración.

## Bloqueantes
- P0 · Sin enunciado del reto no hay definición de éxito: se puede cumplir CDK + Lambda Python + DynamoDB y aun así quedar desierto por «estándares» no publicados. → Conseguir el enunciado (panel, soporte o canal de organizadores de pey) antes de la etapa 2; hasta entonces trabajar solo la etapa 1 (reversible).
- P1 · Postgres sostiene hoy garantías que DynamoDB no da gratis: `FOR UPDATE` (3 sitios en `src/core.js`), `ON CONFLICT` (8), cuota atómica de cobros vivos (`MAX_LIVE`), reservas de reconciliación y de presupuesto del agente, contador de PIN, y agregados (`AVG`, `SUM`, `GROUP BY`) de métricas. → Cada una necesita equivalente explícito (condition expressions, `TransactWriteItems`, TTL) y su prueba; las métricas pasan a calcularse en lectura sobre un conjunto acotado.
- P1 · Calendario: 11 días, una persona, y el 2.º corte del 12-dic es el mismo día del cierre del bounty. Una migración que deja a ya-cayo roto en esa fecha es el peor resultado. → ya-cayo sigue en Vercel/Postgres hasta que la pila AWS pase la misma suite; nada se apaga.
- P1 · Costo: «$0» depende de niveles gratuitos que no verifiqué en vivo (API Gateway puede ser gratis solo el primer periodo de una cuenta nueva; Secrets Manager cobra por secreto; logs sin retención). → Presupuesto de AWS con alerta ≤ $1, secretos en SSM Parameter Store estándar, retención de logs corta; Diego confirma en Billing.

## Debería
- P2 · La suite actual (135 pruebas, Node + Postgres real) no se traslada sola: las pruebas de contrato (cuerpo HTTP in/out) deben reutilizarse contra la nueva pila; las de SQL no.
- P2 · «Servir páginas desde la Lambda» o S3 + CloudFront: decidir una sola; el CSP y los encabezados de `vercel.json` hay que reproducirlos.

## Arquitectura propuesta por etapas
1. **Etapa 0 · cerrar H5/H6 y el 2.º corte tal cual** (Vercel + Postgres). Sin cambios de infraestructura.
2. **Etapa 1 · contrato y esqueleto CDK:** congelar el contrato HTTP actual como pruebas independientes del backend; CDK con una Lambda Python de `/health` + API Gateway HTTP API + una tabla DynamoDB + parámetros SSM; `cdk deploy` reproducible. Reversible: no recibe tráfico real.
3. **Etapa 2 · núcleo de pagos en Python sobre DynamoDB:** órdenes, transacciones, eventos, entregas, reconciliación (webhook firmado + polling) con las mismas garantías; la suite de contrato corre contra ambas pilas.
4. **Etapa 3 · agente y caja:** `/api/agent` (reglas, luego OpenRouter), voz y páginas.
5. **Etapa 4 · pieza WordPress** (plugin de pasarela para WooCommerce que crea el cobro y espera la confirmación del servidor) **solo cuando exista el enunciado**; supuesto mínimo marcado NO VERIFICADO.
6. **Corte:** el tráfico se mueve (si se mueve) por decisión y aprobación de Diego; el rollback es no promover.

## Qué recortaría
Si el 7-dic la etapa 2 no pasa la suite de contrato, se entrega ya-cayo en Vercel para los lugares generales y se abandona el bounty; la migración no puede costar el 2.º corte.

## NO VERIFICADO
- Enunciado, criterios y compatibilidad bounty + ranking general.
- Niveles gratuitos vigentes de AWS para una cuenta nueva.
- Que DynamoDB sostenga la cuota atómica de cobros vivos y las reservas sin carreras (hay que probarlo, no suponerlo).
- Que pey acepte el webhook en una URL de API Gateway.
