# Revisión fase 1 · Correcciones de seguridad

- Revisor: Codex · GPT-6 (identificador exacto de variante NO VERIFICADO) · esfuerzo high.
- Fecha: 2026-12-11.
- Hash revisado: 63bd75366a64629c662a71d2066054adee46df71
- esfuerzo: high · P0/P1/P2: 0/0/3

## Veredicto

Apto para elaborar el plan, con tres precisiones P2 pendientes. El hash calculado con `git hash-object intent.md` coincide con la entrada. El intent delimita actores, severidades y aprobación separada de producción; las correcciones del plugin responden al invariante de confirmar únicamente el pedido correspondiente. No encontré una contradicción que obligue a rediseñar el núcleo de pagos.

Leí `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md` y las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Contrasté el intent con backend, plugin, infraestructura y pruebas relevantes. No leí otros informes `review-*.md` ni archivos `plan.md`.

## Bloqueantes (P0/P1: escenario que falla → arreglo)

Ninguno identificado en esta revisión del intent. Los defectos actuales que el propio documento pide corregir no se cuentan como omisiones del intent.

## Debería (P2)

1. **Definir una cota verificable para las lecturas.** `intent.md:18` exige no leer toda la partición «en cada llamada», pero `/api/metrics` ya tiene una caché de 30 segundos (`backend/router.py:217`) y vuelve a leer todo tras invalidaciones (`backend/router.py:167`, `backend/router.py:272`). Una caché equivalente para `/api/day` cumpliría esa redacción aunque una llamada en frío siguiera recorriendo todo el historial. Las consultas completas están en `backend/core.py:522`, `backend/core.py:534` y `backend/core.py:537`; la prueba de capacidad actual solo usa 20 y 50 órdenes (`backend/tests/test_capacity.py:143`). **Arreglo:** declarar si se acepta ese costo periódico o se exige que la lectura quede acotada respecto al historial; fijar volumen y presupuesto medibles, frescura admisible y preservación de totales, excepciones y aislamiento entre negocios. Comprobar también caché fría e invalidaciones, sin resolverlo truncando silenciosamente resultados.

2. **Hacer comprobable la rotación y su excepción.** `intent.md:17` permite cerrar con «queda documentado por qué no», sin plazo ni secretos concretos. Hoy la API key, el secreto de tienda y el secreto de webhook del negocio principal quedan capturados durante toda la vida de `_app` (`backend/router.py:419`, `backend/router.py:433`, `backend/router.py:435`, `backend/router.py:469`), mientras otros negocios tienen recarga temporal (`backend/router.py:450`, `backend/router.py:461`). Rotar SSM podría seguir sin surtir efecto durante un tiempo indefinido y aun así darse por terminado con una explicación. **Arreglo:** enumerar los secretos cubiertos, el plazo máximo de adopción y rechazo del anterior, y el comportamiento si SSM falla. Exigir una prueba con la misma instancia caliente que cubra HTTP y barrido. Si se conserva una excepción, que requiera la decisión escrita de Diego prevista en `intent.md:20`, junto con el procedimiento operativo para hacer efectiva la rotación.

3. **Dar trazabilidad al alcance completo de la auditoría.** `intent.md:10` remite a hallazgos numerados externos, incluidos dos que requerían decisión, pero los criterios de `intent.md:13` a `intent.md:20` no permiten determinar qué hallazgo corresponde a cada corrección ni cuáles quedan pendientes de Diego. Con «todas las correcciones» como encargo, podría cerrarse el cambio con los criterios visibles satisfechos y un hallazgo original sin resolución. **Arreglo:** incorporar una relación saneada de identificador → resultado esperado o decisión pendiente, y señalar cuáles se separan a usabilidad. Puede ser un resumen sin payloads, credenciales ni detalles de explotación; no hace falta publicar los informes privados.

## NO VERIFICADO

- No accedí a los informes originales de auditoría: no puedo confirmar que el inventario sea completo ni validar la afirmación de que solo incluye hallazgos reproducidos (`intent.md:10`).
- No hay implementación revisada en esta fase. No ejecuté la suite completa ni afirmo que esté en verde. `scripts/py-test.sh:26` instala dependencias y sintetiza dentro del repo; el permiso de esta sesión limita las escrituras al informe. Revisé las pruebas existentes por lectura.
- Sí ejecuté comprobaciones aisladas desde `/private/tmp`, sin escrituras de bytecode y con el Python existente de `infra/.venv`: una firma sintética no ASCII produce `TypeError` en `verify`; dobles de BD muestran que `metrics` consulta `ORDER` y `RECORD` sin límite, y que `day_cut` consulta `RECORD` sin límite. Son comprobaciones locales del estado actual, no pruebas de las futuras correcciones.
- No comprobé AWS, SSM real, restauración, configuración desplegada, costos efectivos ni comportamiento en WordPress/WooCommerce real. La aprobación de despliegue sigue siendo independiente (`intent.md:28`; `docs/agentes.md:17`).
