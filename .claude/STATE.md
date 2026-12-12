# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial vive en `docs/changes/` y en git.

## Siguiente acción
**Cerrar H1a con Qwen:** corregir y comprobar el P1 de la cuarta ronda: extender al pagador público el tratamiento de `PENDREC` que ya protege a la tienda. La corrección está aplicada y las nueve pruebas del contrato público pasan; incluye respuestas reales backend→DOM y una mutación que detecta la retirada del arreglo. Verificación completa en verde: 61 JS, 156 backend, 19 infraestructura, PHP y CDK. El polling del pagador pasa a 5 s para conservar el presupuesto de 10 RCU / 10 WCU; falta presentar el commit concreto y solicitar otra revisión independiente.

Diego autorizó la cuarta ronda y exclusivamente el barrido automático de secretos, sin abrir `.env*` ni mostrar valores; el barrido terminó sin hallazgos. La cuarta revisión detectó el P1 público y su informe se conserva sin alterar. La ronda adicional autorizada se consumió: para confirmar el nuevo arreglo y publicar hace falta autorización de otra ronda con el mismo modelo y esfuerzo, porque el flujo global fija un máximo de tres. No repetir la pregunta del barrido. Merge y producción requieren aprobaciones separadas.

**H1b continúa aparte**, en el worktree de Orca `visual-h1b-certainty` desde main: primeras funciones de estado/render aplicadas y 24 pruebas existentes de caja en verde; la matriz nueva y el resto del hito siguen pendientes. Completar QR roto, bloqueo/aviso de creación, bandeja con folios, mensajes por cobro, salida del reporte y guardado seguro. No darlo por cerrado con esta primera parte.

Diego aprobó los 4 hitos y backend si hace falta. **Qwen propone el código y las pruebas**; Codex coordina, revisa, adapta los helpers de prueba, aplica y verifica en esta retomada. Se usaron Qwen local `tmax-9b` y `qwen2.5-coder:7b`; las propuestas incorrectas se descartan. `capturas/` sigue local, ignorada en `.git/info/exclude`. No leer manualmente `.env*` ni `*.local.md` (solo barrido automático autorizado), no tocar Cognito/producción y no reanudar la sesión anterior.

Plan: `docs/changes/2026-12-11-visual-design-review/plan.md`. Tras H1a: H1b caja → H3 → H2 → H4 → H5 evidencia, un PR por hito. Antes de prometer el calendario, reestimar con el rendimiento observado: los modelos pequeños exigieron varias correcciones semánticas, especialmente en pruebas. No recortar silenciosamente lo aprobado. El 15-dic queda para cierre.

**Entrega: 15-dic-2026 23:59** (portal pey.build). Pendiente de Diego, a mano: voz real con micrófono, VoiceOver/TalkBack, pago real de $0.01 desde el celular del pagador, crear el usuario del jurado (`scripts/merchant.py`; correo y contraseña, no PIN, en `docs/entrega/*.local.md`), revisar `descripcion.md` e `instrucciones.md` y pasarlos a los `*.local.md`, video (13–14 dic, rotular lo simulado) y entrega.

## Reglas vivas de la caja
- Cada commit lleva antes la revisión previa de Codex (`sh ~/.claude/skills/medium-change/pre-push-review.sh --change <carpeta> --effort high`; cuota alta: una pasada acotada). Cierre con `~/.claude/bin/pr-close <N>`; el merge pide aprobación de Diego (el repo no declara `deploy: tag`).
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
