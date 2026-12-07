# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial de decisiones vive en `docs/changes/` y en git.

## Siguiente acción
**En curso (Diego, 2026-12-07): agente con IA en AWS** (`docs/changes/2026-12-07-aws-capture-agent/`): H1–H5 hechos. Falta que Diego revise los textos y complete el formulario (las versiones `docs/entrega/*.local.md`, ignoradas, llevan la URL de AWS; falta pegar el PIN). La URL de AWS no va en el repo. La entrega con IA en Vercel se canceló (PR #32 cerrado). Deploy, SSM y llamadas reales: con aprobación de Diego.
0. **Bounty WordPress de pey** (`docs/changes/2026-12-01-wordpress-bounty/`; historial y decisiones en su `plan.md`). Mismo proyecto y misma key de pey; AWS aislado por `metadata.awsAttempt`, confirma por polling y barrido programado. Código en `backend/`, `infra/` y `wordpress/`; verificación `node --test && sh scripts/py-test.sh` (requiere Docker y antes `sh scripts/pg-test.sh`). **Siguiente:** H4 cerrado; el stack se congela (solo bloqueantes) y sigue H5/H6 según `plan.md`. Cada push necesita antes la revisión previa de Codex del commit (`~/.claude/skills/medium-change/pre-push-review.sh --change docs/changes/2026-12-01-wordpress-bounty --effort high`); cierra con `~/.claude/bin/pr-close <N>`. Si el pago devuelto por Santander (cuenta de prueba de Adrian, motivo desconocido) se repite, preguntar a Adrian o a pey. **Decisiones abiertas:** ¿se adelanta el cambio de autoridad/webhook a AWS como corte único cuando AWS esté probado? (requiere actualizar H6 y aprobación de Diego); si el organizador exige alojar el WordPress en AWS (Lightsail $7/mes solo 9–14 dic; anotar en `organizers.md`); P2 fuera de los PR: plugin de tienda: conservar los intentos anteriores al renovar el QR (#20; requiere decisión de Diego, cambio mediano), pedidos de más de 3 h y de más de 20 en el cron (#21) y AWS: liberar el cupo si se pierde la respuesta de DynamoDB (#25). No se corrigen sin decisión de Diego. Riesgo de costo aceptado por Diego: cuerpos grandes a la HTTP API (≈ $104/mes en el peor caso, `infra/README.md`). Pendiente de probar: en el WordPress local, que el WP-Cron recupere un pedido autocancelado y pagado antes. Ojo: `test/qr.test.js` tiene esperas fijas de 100 ms que fallan de forma intermitente, y el contrato «card or cash» falló una vez con `other side closed` (pasó al repetir); si reaparecen, investigarlos.
1. Agente v2 (`docs/changes/2026-11-15-agente-v2/`): Diego eligió la opción A el 2026-12-01 (sin complemento; push, link de tarjeta e indicador por ticket quedan fuera del 2.º corte). Plan sobre Postgres aprobado en `plan.md`. H1–H4 hechos (IA solo con `fetch` simulado; falta que Diego pruebe el dictado en su móvil). H7 (voz) hecho, falta que Diego pruebe con micrófono real en Chrome de escritorio. **H5 corrido** (`corrida-real.md`: compatible y sin tickets equivocados dados por completos, pero en ese corpus las reglas aciertan más). Diego decidió el 2026-12-07 entregar **con IA** (`mistralai/mistral-nemo`). H6 y el despliegue en Vercel quedaron cancelados el 2026-12-07: los textos de entrega se rehacen sobre AWS (H5 del cambio en curso).
2. Flujo de despliegue en dos pasos: `DATABASE_URL` de Preview apuntando a una base distinta de la de Producción (H4); ajustar la skill `release-version` a `vercel promote`.
3. Rutina de mantenimiento de solo lectura (B.5): no adoptada; decidir con Diego si hace falta.

## Pendientes del 2.º corte (mar 15-dic; ganadores el 19-dic)
- Confirmar en el sitio la hora de cierre y si cambió la postulación (era 10-dic); el anuncio del 7-dic no lo dice.
- Probar con pago real los casos tardío, duplicado y consulta fallida (hoy solo con pey simulado), con la CLABE de prueba.
- UI pendiente de la revisión de Codex (6/6/5): reordenar la caja (recientes antes del formulario), originalidad, foco del teclado al reconstruir la lista.
- Titular real a declarar; qué análisis de `docs/` se publica. Leer el Documento de Premios (bounties a más tardar el 30-nov; puede cambiar prioridades).

## Decisiones abiertas
- CLABE: la propia está verificada, pero producción sigue con la CLABE de prueba (Diego no tiene otra cuenta CoDi para probar).
- `statement_timeout` por rol en Supabase: no incluido, a decidir. Alternativa a re-evaluar: 6543 + `max_pipeline: 1` (producción usa el pooler de sesión 5432).
- Ping diario contra la pausa de Supabase gratuito: cron de Vercel vs GitHub Actions; verificar antes el criterio real de pausa.
- Pendiente de Diego: probar la caja en el navegador.
- Pendiente menor de Claude: copiar el informe de Codex de H1 a `docs/changes/.../revision-diff-codex.md`.
- Rotar el PIN después del 19-dic.
