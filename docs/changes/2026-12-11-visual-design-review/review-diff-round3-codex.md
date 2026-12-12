Implementó: claude · Revisó: codex · gpt-6/high
Fecha: 2026-12-12
Hash revisado: e1cbbac4792efd4a6ed486cef11d3afa1cb23095
Base: 982fab348ed4632705b64e6597d9bd7e96993d78
Destino: main
esfuerzo: high · P0/P1/P2: 0/1/1

## Veredicto

Bloqueado: H1a todavía ofrece pagar cuando falla la consulta a pey; queda además un aviso de duda contrario al plan.

## Bloqueantes (P0/P1: escenario que falla → arreglo)

- P1 · Propagar el fallo de pey hasta la pantalla de WooCommerce. La rama nueva de `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:244` evita el CTA únicamente cuando `yacayo_sync()` devuelve `null`. Sin embargo, si el cliente ya pagó, el webhook aún no llegó y la consulta a pey falla, `reconcile_on_read()` registra el error pero devuelve el id entre los procesados (`backend/reconciliation.py:142`); `store.status()` responde igualmente **200, `status: pending`, `review: false`** (`backend/store.py:117`). Esa respuesta coincide con el pedido, por lo que el plugin termina mostrando **«Pagar con CoDi»** (`wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:250`), sin advertencia de no repetir el pago. Es el fallo de consulta que H1a promete cubrir en `docs/changes/2026-12-11-visual-design-review/plan.md:17` y encaja en el modelo de amenaza de `intent.md:25`: vuelve a invitar a pagar mientras el pago previo sigue sin confirmación en el servidor. **Reproducción comprobada:** creación de un pedido de $30, transacción válida en FakePey, `query_fails=True`, consulta firmada a `store.handle()` y paso de su respuesta real al render PHP: aparece el CTA; al recuperar pey, el mismo pedido pasa a `paid` con la transacción original. **Arreglo:** conservar el resultado de la reconciliación y propagar la incertidumbre al plugin —por ejemplo, respuesta temporal de error cuando no hay pago confirmado y falló la consulta— para mostrar reconsulta y «si ya pagaste, no vuelvas a pagar», sin CTA. Mantener separada la bandera `review`, que representa incidencias conocidas. Añadir una prueba backend→plugin de esta secuencia: las nuevas pruebas PHP simulan errores HTTP recibidos por WordPress (`wordpress/tests/plugin-test.php:250`), pero no este error aguas arriba oculto por un 200.

## Debería (P2)

- P2 · Conservar la advertencia de no repetir el pago cuando ya existe una respuesta anterior. Tras un GET correcto en estado pendiente seguido de un fallo de red, `public/pay.html:124` sustituye el aviso por «Sin conexión: reintentando. Si ya pagaste, se confirmará al reconectar», omitiendo el «no vuelvas a pagar» obligatorio en todo aviso de duda (`docs/changes/2026-12-11-visual-design-review/plan.md:10`). La rama `offline` sí incluye esa advertencia, pero solo se usa cuando todavía no hay `v` (`public/pay.html:106`). **Comprobado en VM con dos consultas sucesivas:** el mensaje omite la advertencia y siguen visibles el QR y la ayuda para escanearlo. **Arreglo:** incluir «si ya pagaste, no vuelvas a pagar» también en el mensaje que usa el estado guardado, tanto en `waiting` como en `closing`; añadir una prueba de respuesta correcta → fallo → recuperación. Se reporta como incumplimiento de copy de certeza, sin exigir aquí los plazos de H3.

Comprobaciones: HEAD y base coinciden con los proporcionados; revisión del diff de tres puntos, sin consultar los informes previos de revisión. En scratch pasaron las **59 pruebas JavaScript, 151 de backend y 19 de infraestructura**, el plugin PHP en Docker y `cdk synth`. La primera ejecución necesitó completar los archivos de soporte del scratch y redirigir las cachés de jsii/npm a una ruta permitida; la ejecución final pasó. Los dos escenarios anteriores se reprodujeron aparte de la suite. `git diff --check` también pasó.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, intent, plan, síntesis y aceptación H1a; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Rige el modelo explícito de `docs/changes/2026-12-11-visual-design-review/intent.md:25`. Alcance de implementación revisado: H1a; los hitos siguientes siguen abiertos en `plan.md:18`. Hashes de los documentos leídos: intent `5f690c6b5fec5dd89888e96534f624187c456386`; plan `747e5b6b1c145a72a87b71780f411fd163808cda`.

## NO VERIFICADO

- Barrido obligatorio del repo con `scripts/secrets-sweep.sh`: no ejecutado porque lee `.env`, prohibido en esta sesión. Las pruebas JavaScript del barrido usan datos sintéticos en scratch y no sustituyen el barrido previo a push.
- Render real a 390 px, QR escaneable y secuencias visuales de H5; las pruebas del pagador y el reproductor usan DOM simulado.
- WooCommerce con tema y base reales, Cognito desplegado, pagos reales, voz y lectores de pantalla. No se accedió a producción.
- Autoría efectiva de las propuestas de Qwen: se leyó la declaración del cambio, sin comprobar los registros de generación.
