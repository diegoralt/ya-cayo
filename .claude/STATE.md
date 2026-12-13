# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial vive en `docs/changes/` y en git.

## Siguiente acción
**Cerrar H1b con su revisión independiente y PR en español**, desde el worktree `visual-h1b-certainty`. La implementación de certeza, mensajes por folio/venta, catálogo y reportes está preparada; aceptación y límites en `docs/changes/2026-12-11-visual-design-review/acceptance-h1b.md`. Los hallazgos de las dos primeras revisiones están atendidos con Qwen, secuencias reales backend→DOM y regresiones que detectan los fallos al retirar sus arreglos. Atender el hallazgo P2 de la revisión nativa del PR #51: el botón de foto conserva su bloqueo mientras coinciden lectura y guardado, con regresión para ambos órdenes. El tercer comentario nativo detectó una recarga de QR bloqueada si llega una consulta incierta durante la carga: la corrección con Qwen y su regresión están preparadas; requieren revisión previa del commit y nueva revisión nativa antes de cerrar. Atender el veredicto real de GPT-6.1-Sol/high; no reutilizar revisiones de H1a. El merge del nuevo PR requiere la orden de Diego según el contrato del repo.

Después, continuar H3 → H2 → H4 → H5 por PR, conservando Qwen para toda implementación. H3 debe completar plazos concretos, clasificación de errores y liberación de acciones sin perder el intento de creación. Producción/Cognito siguen esperando aprobación expresa; los cambios preparados no se despliegan por merge.

Modelos de esta continuidad: Qwen local `qwen2.5-coder:7b` y `tmax-9b` (familia Qwen35); revisión GPT-6.1-Sol/high. Codex coordina, revisa, integra las propuestas y adapta los helpers a las interfaces reales. Los fragmentos que inventaban APIs o simulaban la lógica del producto fueron descartados. Capturas locales ignoradas; servidor y pestaña propios cerrados. No leer manualmente `.env*` ni `*.local.md`; solo el barrido automático está autorizado.

Diego aprobó los 4 hitos y backend si hace falta. **Qwen propone el código y las pruebas**; Codex coordina, revisa, adapta los helpers de prueba, aplica y verifica en esta retomada. Se usaron Qwen local `tmax-9b` y `qwen2.5-coder:7b`; las propuestas incorrectas se descartan. `capturas/` sigue local, ignorada en `.git/info/exclude`. No leer manualmente `.env*` ni `*.local.md` (solo barrido automático autorizado), no tocar Cognito/producción y no reanudar la sesión anterior.

Plan: `docs/changes/2026-12-11-visual-design-review/plan.md`. Tras H1a: H1b caja → H3 → H2 → H4 → H5 evidencia, un PR por hito. Antes de prometer el calendario, reestimar con el rendimiento observado: los modelos pequeños exigieron varias correcciones semánticas, especialmente en pruebas. No recortar silenciosamente lo aprobado. El 15-dic queda para cierre.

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
