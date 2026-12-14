# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial vive en `docs/changes/` y en git.

## Siguiente acción
**Revisión visual:** H4 de la caja (acceso: estados «Abriendo/Terminando de entrar…», errores mapeados, PKCE limpio, salida clara, aviso de sesión vencida, negocio visible) está en la rama `feat/visual-h4-access`; falta revisión previa, PR en español y probar el acceso real en un navegador (no verificado). La infra de Cognito (G02–G06, A25) queda recortada. **H3b, pendiente:** aviso a los 8 s en la caja y hora de actualización del reporte (`paintDay()`), con pruebas; y reconsultar una creación cuyo POST venció (35 s) antes de rehabilitar «Cobrar» (hoy el mismo intento se reenvía, sin duplicar), con prueba del flujo completo. Sigue H5 (evidencia, con la revisión a 390 px). Qwen local propone el código; sus propuestas se revisan y corrigen. Lo que no cabe antes del 15-dic 23:59 se recorta en el orden del plan y se avisa a Diego. Merge y `cdk deploy` piden su aprobación.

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
