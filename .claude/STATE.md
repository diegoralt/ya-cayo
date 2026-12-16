# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial vive en `docs/changes/` y en git.

## Siguiente acción
**Entrega: 15-dic-2026 23:59** (pey.build). Rama `feat/end-user-copy`: ejecutar `docs/changes/2026-12-15-end-user-copy/plan.md` (cambio y deploy de hoy aprobados; merge y deploy se vuelven a pedir). Tope: desplegado 21:00; si no, grabar con textos actuales y rótulos.

Después: grabar la caja por voz **en el celular de Diego** y abrir el enlace de pago en la Mac para leer el QR con ese mismo celular. Clips de tienda ya grabados en `~/Desktop/video-ya-cayo/` (no regrabar WooCommerce). El emulador se descartó: no abre el micrófono de la Mac (CoreAudio). Armar video ≤ 3 min (playbook `playbooks/produccion-contenido-video-ia.md` en origin/master de `~/Desktop/dr_kings_ia`); tomas de voz detenidas (41) en `/private/tmp/claude-501/-Users-diego-r-kings-Desktop-projects-ai-ya-cayo/52467a54-68b9-4948-b09d-261338576dc0/scratchpad/video`, relanzar con `HF_HUB_OFFLINE=1 ~/.orca/bots/kings/tts/.venv/bin/python scripts/video/pick_takes.py voice.json takes` y agregar las frases de la caja («Le digo qué vendí, y arma la cuenta.», «El cliente escanea y paga desde su banco.», «¡Ya cayó! Lo confirma el servidor, no una captura.»).

Pendiente de Diego: borrar productos en inglés del catálogo (Hot Coffee, Espresso, Cappuccino), crear el usuario del jurado (`scripts/merchant.py add -`), aprobar el video, subirlo y enviar el formulario. `descripcion*.md` e `instrucciones*.md` aún dicen que el plugin no se probó con pago real: corregir.

El WordPress local quedó apuntando a producción (sin los ajustes de prueba).

**Decisión abierta:** mensaje claro en la tienda cuando el pedido pasa de $50 (hoy sale un error genérico; se puede resolver solo en el plugin).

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
