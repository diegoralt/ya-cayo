# Verificación de cierre · fase 2 · bounty WordPress

Revisor: Codex · GPT-6 (variante exacta no expuesta).
Fecha: 2026-12-02 · America/Mexico_City.
Hash revisado: 04a08ba3f5ba27925d5be3dda2b99c88381b8be2
esfuerzo: high · P0/P1/P2: 0/2/1

`git hash-object plan.md` coincide con el hash recibido. Otras entradas: `organizers.md` (`b7fdab439172614e816aa4cab5e1114b93765473`) y `review-plan-codex.md` (`135e2538442a49d3bcabc11ca6824ea6585957dd`). Código contrastado: HEAD `3f2b2d760e2a9cc9b1aad293bf57d550f5d6be9c`. Las rutas son relativas a la raíz; los documentos sin directorio abrevian `docs/changes/2026-12-01-wordpress-bounty/`.

Fuentes normativas leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` y `docs/agentes.md` completo desde la raíz; referencias globales `~/.claude/reference/ai-native-workflow.md` —«Revisión cruzada» y «Modelo y esfuerzo»— y `~/.claude/reference/untrusted-content.md`. Se consultaron también `docs/arranque.md`, `docs/contexto.md` y la matriz citada por el plan. Alcance limitado a los tres P1 anteriores y al cambio de key/webhook/polling del 2-dic; no es otra revisión general.

## Veredicto

**Cierre incompleto: dos P1 anteriores cerrados en el plan y uno parcialmente abierto; un P1 nuevo por aislamiento entre despliegues y un P2 operativo.** El total del encabezado incluye el P1 anterior pendiente.

Confirmar mediante polling autenticado a pey **no viola por sí mismo** la regla de `CLAUDE.md:23`: el respaldo puede confirmar sin haber recibido un webhook. El webhook firmado solo dispara la consulta (`src/reconciliation.js:22`, `src/reconciliation.js:61`); la lectura también la ejecuta (`src/reconciliation.js:73`). `src/core.js:103` consulta las transacciones del QR guardado y `src/core.js:83` exige estado `PAID`, importe exacto, MXN y pago dentro del plazo; `src/core.js:85` deduplica por transacción y `src/core.js:116` conserva la entrega única. Esa interpretación está ejercitada expresamente en `test/webhook.test.js:77` y `test/reconciliation.test.js:43`.

Mantener el webhook en Vercel conserva su canal actual. Compartir la key requiere, además, aislar la correlación de los cobros: `test/qr.test.js:176` solo acredita el caso de QR e intento desconocidos; no demuestra que cualquier evento originado en AWS carezca de efectos en Vercel. Tampoco acredita la misma disponibilidad de confirmación al convertir el respaldo en canal único.

## P1 cerrados / abiertos

1. **Matriz de garantías: cerrado en el plan.** H1 exige fixtures HTTP y efectos persistidos de las suites identificadas, ejecutables contra Node (`plan.md:16`). H2 incorpora la matriz de `review-codex.md` y exige una prueba por garantía, añadiendo recibido/procesado, respuesta incierta, dueño viejo, ventanas con TTL presente y presupuesto concurrente (`plan.md:17`); H3 cubre contratos HTTP y adaptación de API Gateway (`plan.md:18`). Esto resuelve la omisión de aceptación señalada en `review-plan-codex.md:18`. La existencia y suficiencia de las pruebas Python siguen pendientes de implementación.

2. **Controles de costo: cerrado en el plan.** H1 pasa de estimar a implementar Budgets con alerta, throttling, concurrencia reservada, retención de logs y procedimiento de suspensión/limpieza; exige aserciones CDK que fallen si faltan los controles enumerados (`plan.md:16`). H3 exige prueba de polling con tope y H4 evidencia de Billing (`plan.md:18`, `plan.md:19`). Se atiende el bloqueo de `review-plan-codex.md:20`; no se certifican umbrales efectivos, capacidad ni factura cero.

3. **Contrato monetario WooCommerce: parcialmente abierto — P1.** H3 ya fija total autorizado en MXN desde el servidor de tienda, separa el centavo de prueba, impide reutilizar un intento con otro total y exige recuperación idempotente (`plan.md:18`). Falta exigir **autenticación de la creación**, pedida en `review-plan-codex.md:22`: solo se autentica explícitamente la consulta de estado. Escenario que el contrato todavía permite: un cliente suplanta tienda/pedido al crear un intento con total reducido; AWS cobra exactamente ese total presentado y la consulta autenticada devuelve `paid`, sin una asociación confiable con el total autorizado por WooCommerce. Arreglo: exigir creación autenticada y vinculación persistida tienda/pedido/intento/importe/moneda; al sincronizar, comprobar esa asociación y el total vigente del pedido. Añadir pruebas de creación sin credencial, suplantación y total manipulado que nunca liquiden el pedido. «Total autorizado» debe tener un mecanismo de confianza explícito.

## Hallazgos nuevos (P0/P1/P2)

- **P0: ninguno.**

- **P1 · La misma key no garantiza que los intentos AWS sean desconocidos en Vercel.** `organizers.md:12` da por hecho el 200 sin efecto, pero Vercel busca primero por QR y luego por `metadata.attempt` (`src/reconciliation.js:40`, `src/reconciliation.js:43`). El cliente puede suministrar ese identificador (`src/server.js:122`), que se manda a pey sin un espacio de nombres del despliegue (`src/core.js:61`). Escenario: existen intentos con el mismo valor en ambos despliegues; el de Vercel aún está creándose y un pago AWS genera el webhook durante esa ventana. Vercel adopta el QR AWS (`src/reconciliation.js:48`) y consulta su pago; si importe, moneda y fecha coinciden, habilita la orden Vercel. AWS puede confirmar el mismo pago en su BD: la deduplicación local de `src/core.js:85` no impide dos órdenes pagadas y dos entregas entre despliegues. No requiere falsificar la firma: pey firma metadata de un QR creado legítimamente. Arreglo: imponer en AWS un identificador de correlación generado por el servidor y separado del espacio aceptado por Vercel; no copiar intentos/QR del servicio actual. Antes del ensayo real, exigir una prueba entre dos almacenes con el mismo intento de cliente, orden Vercel creándose y webhook AWS adelantado: ningún QR, estado ni transacción de negocio Vercel debe cambiar. Esto puede resolverse en el backend AWS sin modificar `src/`, conforme a `plan.md:24`.

- **P2 · Polling en lectura conserva una ventana finita, no la disponibilidad del webhook.** `organizers.md:12` invoca la reconciliación existente, que solo consulta órdenes con QR y hasta 1.800 s después de vencer (`src/reconciliation.js:7`, `src/reconciliation.js:67`, `src/reconciliation.js:74`). Un pago puntual cuyo primer acceso posterior ocurre fuera de esa ventana seguirá pendiente por la lectura normal; sin webhook AWS no habrá ese disparador alternativo. El límite es deliberado y está probado (`test/reconciliation.test.js:25`, `test/reconciliation.test.js:64`), por lo que no es una nueva vulneración de autenticidad del pago. Arreglo: definir en el plan quién ejecuta polling, con qué frecuencia y cómo recupera pagos pendientes fuera de ventana, sin consultas ilimitadas; ensayar página cerrada, ausencia de webhook y recuperación tardía. Hasta entonces, declarar esa limitación al afirmar paridad de garantías.

## NO VERIFICADO

- No se ejecutaron `node --test`, Postgres, DynamoDB Local, CDK ni pruebas entre despliegues. Se verificaron el hash, el texto del plan y las rutas de código/pruebas citadas; los escenarios nuevos se derivan de ellas, no de un ensayo ejecutado. `scripts/pg-test.sh:52` escribe fuera del informe autorizado y no se invocó.
- Implementación Python, autenticación efectiva del plugin, aislamiento de identificadores, programación de polling, permisos, controles reales de costo y preservación de datos al suspender/destruir: pendientes de evidencia en los hitos (`plan.md:16`, `plan.md:18`, `plan.md:19`).
- Cuenta, créditos y respuesta oficial del reto siguen sin acreditarse aquí (`organizers.md:3`, `organizers.md:17`). No se reevalúa elegibilidad ni se consultaron fuentes externas.
- No se leyeron secretos, no se hicieron pagos ni llamadas a producción, no se movió el webhook y no se desplegó infraestructura. Solo se escribió este informe. Su cierre no constituye aprobación de Diego para el ensayo ni para el cambio de autoridad (`plan.md:29`, `organizers.md:12`).
