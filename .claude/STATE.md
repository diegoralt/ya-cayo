# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial de decisiones vive en `docs/changes/` y en git.

## Siguiente acción
0. **Bounty WordPress de pey** (`docs/changes/2026-12-01-wordpress-bounty/`; historial y decisiones en su `plan.md`). Mismo proyecto y misma key de pey; AWS aislado por `metadata.awsAttempt`, confirma por polling y barrido programado. Código en `backend/`, `infra/` y `wordpress/`; verificación `node --test && sh scripts/py-test.sh` (requiere Docker y antes `sh scripts/pg-test.sh`). **Siguiente:** PR #19 abierto: atender la revisión de Codex en GitHub (`address-review`) y, cuando quede sin hallazgos, `~/.claude/bin/pr-close 19` (Diego decide el merge). Cada push necesita antes la revisión previa de Codex del commit (`pre-push-review.sh --change docs/changes/2026-12-01-wordpress-bounty --effort high`). Después: H4 (`cdk deploy` con aprobación de Diego en cada paso; crear `/yacayo/store-secret`; confirmar en AWS real que la ráfaga de creaciones no se limita con 10 WCU). **Decisiones abiertas:** ¿se adelanta el cambio de autoridad/webhook a AWS como corte único cuando AWS esté probado? (requiere actualizar H6 y aprobación de Diego); si el organizador exige alojar el WordPress en AWS (Lightsail $7/mes solo 9–14 dic; anotar en `organizers.md`); P2 fuera del PR #19: pago que pey muestra solo después de renovar el QR de la tienda (#20; la carrera con una confirmación simultánea ya está corregida) y pedidos de más de 3 h en el cron (#21). Riesgo de costo aceptado por Diego: cuerpos grandes a la HTTP API (≈ $104/mes en el peor caso, `infra/README.md`). Pendiente de probar: en el WordPress local, que el WP-Cron recupere un pedido autocancelado y pagado antes. Ojo: `test/qr.test.js` tiene esperas fijas de 100 ms que fallan de forma intermitente; si reaparece, investigarlo.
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
