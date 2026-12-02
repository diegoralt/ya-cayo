# Plan: bounty WordPress de pey, mismo proyecto, migración por etapas a AWS

Entradas: `docs/changes/2026-12-01-wordpress-bounty/{intent,synthesis,review-claude,review-codex}.md`.

## Contexto
Diego quiere ir por el bounty de WordPress (60,000 MXN + 12 meses MAX). Elegibilidad publicada: todo desplegado con AWS CDK, APIs en Lambda + API Gateway con funciones en Python, DynamoDB si guarda datos. El enunciado y los criterios del reto **no se conocen** (NO VERIFICADO). Decisión de Diego: mismo proyecto, con una etapa de migración. Principio de la revisión de Codex que se acepta: **hasta el 12-dic Vercel/Postgres es la única autoridad del servicio actual**; AWS es un despliegue aislado que no recibe órdenes, entregas ni el webhook de la key actual. Hoy no hay en la máquina AWS CLI, CDK, boto3 ni credenciales; sí hay Python 3.14, Node 24 y Docker.

## Hitos
- [ ] H0 Aclarar y acotar (meta mié 2-dic, mediodía). Diego envía a los organizadores las preguntas de `review-codex.md` (enunciado, ¿plugin WooCommerce?, host WordPress, qué significa «todo en CDK», ¿bounty + ranking general a la vez?, ¿URL evaluada migrada antes del 12-dic?) y trae cuenta de AWS (plan, región, créditos) y si pey permite una segunda key del mismo titular. **Si no hay respuesta o exigen la URL actual migrada: se pausa el bounty y el trabajo sigue en H5/H6.** · valida: a mano; las respuestas se guardan en `docs/changes/2026-12-01-wordpress-bounty/organizers.md`
- [ ] H1 Contrato congelado y esqueleto CDK (2–3 dic). Pruebas de contrato HTTP (cuerpos in/out, códigos, cabeceras) independientes del backend, extraídas de `test/server.test.js` y `test/webhook.test.js`; proyecto CDK en Python (`infra/`) con HTTP API + una Lambda Python `/health` + una tabla DynamoDB + parámetros SSM; inventario de recursos y estimación de costo por recurso. Sin desplegar. · valida: `cd infra && cdk synth` sale 0 y las pruebas de contrato pasan contra el backend Node actual
- [ ] H2 Núcleo transaccional en Python sobre DynamoDB (4–6 dic). Portar `src/core.js`, `src/pey.js`, `src/reconciliation.js` con la matriz de garantías de `review-codex.md` (versión por orden, ítems de guarda únicos, tres slots de cobro, lease con dueño, PIN por generación, reserva de presupuesto). Enteros para centavos. · valida: suite de contrato + pruebas de carreras (cuota de 3, pago doble, entrega única, QR adelantado, PIN en ráfaga) contra DynamoDB Local en Docker, en verde. **Corte: si no hay paridad el 6-dic, se recorta y no se mueve tráfico.**
- [ ] H3 Flujo vertical y pieza WordPress (7–8 dic). APIs de `src/server.js` en la Lambda (router pequeño; `isBase64Encoded`; IP de `requestContext.http.sourceIp`), páginas estáticas con S3 + CloudFront o desde la Lambda (una sola, decidida en H1), `/api/agent` primero «por reglas, sin IA». Plugin WooCommerce mínimo (PHP) **solo si H0 lo confirma**: crea el intento en el servidor de la tienda, redirige a `/pay/:token`, sincroniza estado consultando a AWS con autenticación; nunca confía en el retorno del navegador. · valida: contrato + pruebas de seguridad del cliente anónimo (firma faltante/alterada, replay, cabeceras forjadas, polling con tope) en verde
- [ ] H4 Ensayo y congelación (9–10 dic). `cdk deploy` completo en la cuenta de Diego, un pago real de $0.01 con segunda key (si no existe, ensayo simulado y se declara), evento repetido, entrega única, rollback ensayado; Billing revisado antes y después. · valida: aprobación explícita de Diego para cada paso en AWS y checklist firmada en `docs/changes/.../ensayo.md`
- [ ] H5 Entrega (11–12 dic). Congelar funciones, corregir solo bloqueantes, revisar repo público (`sh scripts/secrets-sweep.sh`), video y documentos. Si AWS no está listo, se entrega ya-cayo actual y se declara que no se acreditó el bounty. · valida: `node --test` + suite Python en verde
- (Después del corte) H6 migración de autoridad y datos: cambio mediano aparte, solo si sigue siendo útil y con reversa probada.

## Archivos (patrón)
Nuevos: `infra/` (CDK Python), `backend/` (Lambda Python y su suite), `wordpress/` (plugin, solo si H0 lo confirma), `docs/changes/2026-12-01-wordpress-bounty/*`. Se reutilizan sin cambiar `public/cashier.html`, `public/pay.html`, `public/voice.js` y `src/catalog.js` como referencia del catálogo. `src/` y `supabase/` no se tocan (Vercel/Postgres siguen intactos).

## Verificación
- `verification:` del CLAUDE.md pasa a cubrir también Python/CDK (`node --test` + comando de la suite Python) en H1; hoy `node --test` no valida el nuevo backend.
- Fase 4 (dinero): `sh ~/.claude/skills/medium-change/pre-push-review.sh --change docs/changes/2026-12-01-wordpress-bounty --target main`, tope 3 rondas.
- Producción, AWS real, secretos y webhook: solo con aprobación de Diego. Cuenta y tarjeta de AWS las hace Diego.

## Presupuesto de recursos y riesgos
Claude ≤ 6M de peso desde el intent; Codex ≤ 15% semanal (orientativo). Riesgos: enunciado desconocido; 11 días con una persona; «mismas garantías» en DynamoDB sin equivalentes directos de FK/CHECK/RLS/agregados; costo no certificable como $0; una key de pey = un webhook; que «todo en AWS» exija migrar la URL evaluada antes del 12-dic.
