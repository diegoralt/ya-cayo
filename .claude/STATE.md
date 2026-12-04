# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial de decisiones vive en `docs/changes/` y en git.

## Siguiente acción
0. **Bounty WordPress de pey** (`docs/changes/2026-12-01-wordpress-bounty/`): plan aprobado por Diego (2-dic). Mismo proyecto y misma key de pey; AWS aislado por `metadata.awsAttempt` y confirma por polling + barrido programado. Fase 2 cerrada: verificación de Codex ronda 2 (`verification-p1-codex-2.md`) sin hallazgos (0/0/0). **Decisión abierta:** ¿se adelanta el cambio de autoridad/webhook a AWS? Codex: sí, como corte único cuando AWS esté probado (pausa en Vercel, reconciliar pendientes, vuelta definida, conservar `awsAttempt`); requiere actualizar H6 del plan y aprobación de Diego. H0, H1 y el núcleo de H2 hechos en la rama `feat/wordpress-bounty-h1` (sin push): contratos HTTP `test/contracts/http.json`, aislamiento `awsAttempt`, CDK en `infra/` (sin concurrencia reservada: cuenta con tope de 10), inventario y procedimiento en `infra/README.md`. Verificación nueva: `node --test && sh scripts/py-test.sh` (requiere Docker y `sh scripts/pg-test.sh`). DynamoDB aprovisionada 10/10 y ráfaga 10 (decididas, en el plan). Núcleo H2 en `backend/` (`core.py`, `pey.py`, `reconciliation.py`): una tabla sin GSI, una prueba por garantía en `backend/tests/test_guarantees.py` sobre DynamoDB Local (lo levanta `py-test.sh`). **Siguiente:** cerrar H2 con el router Lambda mínimo y el runner Python de `test/contracts/http.json` (eventos HTTP API v2 en proceso; lo no portado, p. ej. el agente por reglas, como omitido por nombre en la salida), y cablear en CDK la Lambda del router y EventBridge Scheduler para `sweep()` (H3). Push/PR solo tras fase 4 (`pre-push-review.sh --effort high`). Sin `cdk bootstrap`/`deploy` sin aprobación de Diego.
1. Agente v2 (`docs/changes/2026-11-15-agente-v2/`): Diego eligió la opción A el 2026-12-01 (sin complemento; push, link de tarjeta e indicador por ticket quedan fuera del 2.º corte). Plan sobre Postgres aprobado en `plan.md`. H1–H4 hechos (IA solo con `fetch` simulado; falta que Diego pruebe el dictado en su móvil). H7 (voz) hecho, falta que Diego pruebe con micrófono real en Chrome de escritorio. **Siguiente: H5** (corrida real acotada contra OpenRouter, meta mié 9-dic): necesita de Diego la key con límite de gasto, el modelo y el presupuesto, cargados por `node --env-file` sin que Claude lea `.env`; luego H6 (docs). Modelos a comparar en H5 (precios de la API pública de OpenRouter al 2026-12-01, calidad sin probar): `mistralai/mistral-nemo`, `z-ai/glm-5.3-flash`, `meta-llama/llama-3.1-8b-instruct`; no usar variantes `:batch` ni alias `~…-latest`. Valores sugeridos a confirmar con Diego: `AGENT_MAX_CALL_MICROUSD=500`, `AGENT_DAILY_BUDGET_MICROUSD=200000`. Las variables del agente ya pueden ir a Producción solo tras H5 y con aprobación de Diego. Línea de corte: si H3 no está en verde el lun 7-dic, se entrega H1+H2 «por reglas, sin IA».
   - Pide a Diego: key de OpenRouter con límite de gasto, modelo, presupuesto de H5 y arrancar Docker (`node --test` falla sin él).
2. Flujo de despliegue en dos pasos: `DATABASE_URL` de Preview apuntando a una base distinta de la de Producción (H4); ajustar la skill `release-version` a `vercel promote`.
3. Rutina de mantenimiento de solo lectura (B.5): no adoptada; decidir con Diego si hace falta.

## Pendientes del 2.º corte (sáb 12-dic, 23:59 CDMX)
- Probar con pago real los casos tardío, duplicado y consulta fallida (hoy solo con pey simulado), con la CLABE de prueba.
- UI pendiente de la revisión de Codex (6/6/5): reordenar la caja (recientes antes del formulario), originalidad, foco del teclado al reconstruir la lista.
- Titular real a declarar; qué análisis de `docs/` se publica. Leer el Documento de Premios (bounties a más tardar el 30-nov; puede cambiar prioridades).

## Decisiones abiertas
- CLABE: la propia está verificada, pero producción sigue con la CLABE de prueba (Diego no tiene otra cuenta CoDi para probar).
- `statement_timeout` por rol en Supabase: no incluido, a decidir. Alternativa a re-evaluar: 6543 + `max_pipeline: 1` (producción usa el pooler de sesión 5432).
- Ping diario contra la pausa de Supabase gratuito: cron de Vercel vs GitHub Actions; verificar antes el criterio real de pausa.
- Pendiente de Diego: probar la caja en el navegador.
- Pendiente menor de Claude: copiar el informe de Codex de H1 a `docs/changes/.../revision-diff-codex.md`.
- Rotar el PIN después del 14-dic.
