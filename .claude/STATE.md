# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial vive en `docs/changes/` y en git.

## Siguiente acción
**T8 · textos, comando primero y movimiento** (`docs/changes/2026-12-15-visual-t8-copy-motion/`, rama `feat/visual-t8-copy-motion`): Diego eligió Textos A+B, Acomodo D, Movimiento A+C, subir el comando (campo + «🎙 Hablar» grande con la venta vacía) y mover lo informativo detrás de ⓘ (avisos de IA/voz/foto también, decisión suya). Sigue: leer `review-plan-codex.md` (P0/P1 se corrigen en `candidate-plan.md`), crear `plan.md` con los hitos, implementar H1–H6 en ese orden, `pre-push-review.sh --change <carpeta> --effort high`, PR en español, `pr-close`. Merge, `cdk diff` y `cdk deploy` solo con aprobación de Diego; deploy verificado antes de las 16:00 del 15-dic y ninguno después de las 18:00. Sin Manrope real, sin tocar `backend/` ni Cognito. Decisión: Acomodo A (teclado arriba) descartado.

**Entrega: 15-dic-2026 23:59** (portal pey.build). Pendiente de Diego, a mano: voz real con micrófono, VoiceOver/TalkBack, pago real de $0.01 desde el celular del pagador, crear el usuario del jurado (`scripts/merchant.py`; correo y contraseña, no PIN, en `docs/entrega/*.local.md`), revisar `descripcion.md` e `instrucciones.md` y pasarlos a los `*.local.md`, video (13–14 dic, rotular lo simulado) y entrega.

## Reglas vivas de la caja
- Antes de cada push se requiere la revisión previa de Codex (`sh ~/.claude/skills/medium-change/pre-push-review.sh --change <carpeta> --effort high`; cuota alta: una pasada acotada). Cierre con `~/.claude/bin/pr-close <N>`; el merge pide aprobación de Diego (el repo no declara `deploy: tag`).
- Despliegue manual con aprobación: `cdk diff`, `cdk deploy`, `sh scripts/py-test.sh --smoke https://pey.drkingsia.com` (`infra/README.md`). Reversa: redesplegar el commit anterior.
- Qwen local (ollama) sirve para ediciones mecánicas y funciones puras; Claude revisa la semántica y verifica.

## Otros frentes (resumen)
- **Seguridad:** auditoría del 11-dic hecha; correcciones en `docs/changes/2026-12-11-security-audit-fixes/`. Hallazgos abiertos de usabilidad en la memoria `project-open-review-findings` (no publicarlos en el repo).
- **Varios negocios** (`docs/changes/2026-12-10-merchant-accounts/`): hitos completos. Capacidad: dos cajas caben; con 6 enlaces abiertos habría 429. Antes del primer negocio externo: consultar a legal@pey.mx.
- **Bounty WordPress/WooCommerce** (`docs/changes/2026-12-01-wordpress-bounty/`): probado con pago real de $0.01. Falta probar WP-Cron con pedido autocancelado y pagado después, y reintento tras QR vencido. P2 abiertos sin decisión de Diego (#20, #21, #25). Pendiente de Diego: UX «Volver a la tienda» tras pagar (cambio mediano en `store.py` y `pay.html`).
- **Agente v2** (`docs/changes/2026-11-15-agente-v2/`): se entrega con IA (`mistralai/mistral-nemo`); falta que Diego pruebe el dictado en su móvil y con micrófono real en Chrome. Copiar el informe de Codex de H1 a esa carpeta (menor).
- **Después de la entrega, solo si sobra tiempo:** renombrar a inglés identificadores de la caja (#39); limpiar `/api/metrics` y `deliver`; reordenar la caja (recientes antes del formulario) y foco del teclado al reconstruir la lista.

## Decisiones abiertas
- CLABE: la propia está verificada, pero producción sigue con la CLABE de prueba (sin otra cuenta CoDi no hay con qué probar).
- `.env.example` aún lista variables de Node/Supabase (Claude no lee `.env*`): que Diego lo borre o autorice editarlo.
- `deploy: tag`: sin adoptar; hoy un tag no despliega nada. Decidir si se automatiza (cambio mediano).
- Rutina de mantenimiento de solo lectura (B.5): no adoptada.
- Titular real a declarar y qué análisis de `docs/` se publica; rotar el PIN después del 19-dic (2.º corte: resultados el 19-dic).
