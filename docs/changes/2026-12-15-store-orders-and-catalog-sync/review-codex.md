# Revisión acotada · fase 2

Revisor: Codex · GPT-6 · esfuerzo medium
Fecha: 2026-12-15
Hash revisado: 5aa608e4f2f371ebd51e58638d04229403db9578
esfuerzo: medium · P0/P1/P2: 0/0/0

## Veredicto

Sin bloqueantes P0/P1 identificados en el diseño, en una sola pasada dentro del modelo de amenaza de `intent.md:17`. El plan puede avanzar a implementación; este informe no certifica el código terminado.

`git hash-object` confirma que el hash recibido corresponde a `plan.md`. El hash de `intent.md` es `6eb6cd664c5b76d0a7b865059ca0b3c107273e80`: no coincide con el hash recibido si se pretendía aplicarlo también a ese archivo.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`, e intent y plan de este cambio. Contrasté el diseño con el backend, la caja, el plugin y las pruebas relevantes existentes.

## Bloqueantes

Ninguno identificado:

- Firma y acceso: `plan.md:9` conserva la comprobación de firma antes de devolver el catálogo; el código leído la realiza en `backend/store.py:131`. La ruta de pedidos queda después de la autenticación y la comprobación del negocio activo (`backend/router.py:212`, `backend/router.py:281`). El código actual usa sesión JWT, aunque el plan diga PIN; el diseño remite a la misma protección que `/api/orders` (`plan.md:10`).
- Precios: el plan exige validar identificador, nombre sin etiquetas y precio entero positivo acotado antes de sincronizar, con POST, nonce y permiso `manage_woocommerce` (`plan.md:12`). No prescribe aceptar precios negativos, fraccionarios ni HTML.
- Cobro y listado: las operaciones nuevas son de lectura y la sincronización actúa sobre productos (`plan.md:9`, `plan.md:12`); no agregan una vía para confirmar pagos. El plan conserva `/api/orders` y separa la consulta nueva, incluidos sus errores (`plan.md:10`, `plan.md:11`). La confirmación existente exige coincidencia con el pedido antes de aplicar el pago (`wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:94`).

## Debería (P2)

No evaluados por el alcance solicitado; el contador cero significa que no se reportan P2.

## NO VERIFICADO

- Implementación completa de la caja y del plugin, aún prevista en `plan.md:11` y `plan.md:12`; sus validaciones, permisos y aislamiento de errores deberán materializarse en código. La caja leída todavía consulta únicamente `/orders` (`public/cashier.html:926`).
- Ejecución de `node --test && sh scripts/py-test.sh`. Se inspeccionó la cobertura nueva de firma y listado (`backend/tests/test_store.py:44`, `backend/tests/test_store.py:54`), sin atribuirle un resultado de ejecución.
- Funcionamiento en WordPress/WooCommerce real: el propio plan limita la prueba automatizada a stubs (`plan.md:22`).
- Producción, despliegue y humo (`plan.md:19`): no se realizaron consultas ni operaciones contra producción.
