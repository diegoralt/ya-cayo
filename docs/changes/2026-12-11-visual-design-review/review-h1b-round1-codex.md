Implementó: claude · Revisó: codex · gpt-6.1-sol/high
Fecha: 2026-12-12
Hash revisado: 3560891a88c7e90beda840104365e46be5fb30a6
Base: a3a02527981369b47eee9e1bcd49341180bb6ced
Destino: main
esfuerzo: high · P0/P1/P2: 0/1/2

## Veredicto

NO APROBADO. H1b conserva una carrera que vuelve a ofrecer el QR durante una incertidumbre bancaria conocida; además quedan dos incumplimientos funcionales de recuperación y catálogo. Los timeouts de H3 no se consideran pendientes de este hito.

HEAD, `origin/main` y `git merge-base Base HEAD` comprobados: coinciden con los SHA del encabezado. Se revisó el diff de tres puntos indicado, tomando H1a como base, sin leer informes de revisiones anteriores.

Fuentes leídas desde la raíz: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md` y, en `docs/changes/2026-12-11-visual-design-review/`, `intent.md`, `plan.md`, `progress-h1b.md` y `acceptance-h1b.md`. También se leyeron «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Severidad según `intent.md:25`; los documentos de aceptación se trataron como afirmaciones por comprobar.

Verificación independiente en exportación del SHA a `/private/tmp/h1b-review-jlsfg1vx`: 96/96 pruebas JavaScript, 162/162 de backend con DynamoDB Local, 19/19 de infraestructura, pruebas PHP y síntesis CDK correctas. Fue necesario dirigir las cachés de JSII y npm a scratch por restricciones de escritura. Las reproducciones adicionales ejecutan el módulo completo de caja; la del P1 incorpora respuestas del handler real y la del QR también se comprobó en el navegador de Orca, con datos ficticios y servidor local.

El presupuesto caliente observado coincide con las pruebas: caja 9 RCU/4 WCU por consulta, pagador 4/1, tienda 4/1 y captura 2/4, con 20 y 50 órdenes. La proyección de dos negocios a intervalos reales queda en 9,6 RCU/s y aproximadamente 4,17 WCU/s para 50 órdenes, dentro de 10/10 (`backend/tests/test_capacity.py:165`). No se ampliaron permisos ni el contrato público del pagador en este diff.

## Bloqueantes

- P1 — Una respuesta anterior del listado borra la incertidumbre bancaria y vuelve a ofrecer el QR. Evidencia: `public/cashier.html:335`, `public/cashier.html:663`, `backend/router.py:125`, `backend/reconciliation.py:63`.

  Entrada → resultado incorrecto: con un cobro pendiente seleccionado, queda en vuelo un GET `/api/orders` cuyo resultado contiene `checking:false` y el QR. Antes de que llegue, «Revisar pago» termina con fallo bancario: POST `/reconcile` devuelve `ok:false` y `order.checking:true`; la caja oculta correctamente el QR. Cuando llega aquel GET anterior, `mergeOrderViews()` reemplaza la vista porque las dos respuestas tienen el mismo `ver`. Se vuelve a mostrar «Esperando el pago», el QR y «Pagó de otra forma», aunque no hubo ninguna consulta bancaria exitosa posterior al fallo. La incertidumbre vive en `PENDREC`, cuya escritura no incrementa la versión de la orden. Se conserva un aviso inferior, pero la superficie principal vuelve a ofrecer el pago, contra `plan.md:10` y la precisión de certeza de H1b.

  Comprobado con DynamoDB Local y respuestas reales: GET anterior `ver:1/checking:false`; POST fallido `ver:1/checking:true`. Al entregarlas en ese orden de llegada al módulo completo, el QR pasa de oculto a visible y se habilita el registro en caja. La prueba existente conserva hechos con versiones financieras distintas (`test/cashier-certainty.test.js:50`); la secuencia backend→DOM actual es serial (`backend/tests/test_cashier_certainty.py:48`) y no cubre esta inversión.

  Arreglo: invalidar o descartar las lecturas iniciadas antes del resultado de una acción sobre el cobro, o incorporar una revisión de consulta que permita ordenar también `checking`. No basta con comparar `ver`, ni con fijar `checking:true` permanentemente: una consulta posterior exitosa debe poder recuperarlo. Añadir la regresión con GET demorado → reconciliación fallida → llegada del GET anterior, y comprobar que el QR permanece oculto hasta una consulta posterior válida.

## Debería

- P2 — Reintentar el mismo PNG oculta la salida de recuperación sin volver a cargar la imagen. Evidencia: `public/cashier.html:452`, `public/cashier.html:600`, `public/cashier.html:612`.

  Si la imagen falla y GET `/orders/:id` devuelve los mismos bytes, se elimina `qrFailures`, pero `dataset.s` conserva ese mismo valor y evita reasignar `src`. El render da por recuperado el QR y oculta aviso y botón. En el navegador real, usando un PNG inválido ficticio, después de pulsar reintentar se observó `hidden:false`, `complete:true`, `naturalWidth:0`, con aviso y botón ocultos: queda una imagen rota sin salida. La prueba cambia artificialmente `AAAA` por `BBBB` (`test/cashier-payment-states.test.js:139`), por lo que omite el caso normal de recargar exactamente el mismo cobro. Incumple B24 de `plan.md:18`.

  Arreglo: forzar una nueva carga de la imagen al reintentar, y conservar el estado de fallo hasta comprobar `load`/decodificación satisfactoria; un nuevo error debe mantener la salida visible. Probar respuesta con PNG idéntico, tanto recuperable como inválido, sin crear otra orden.

- P2 — Una lectura tardía restaura el catálogo anterior después de confirmar el guardado. Evidencia: `public/cashier.html:1060`, `public/cashier.html:897`, `public/cashier.html:1266`.

  Con el editor ya poblado, volver a Productos inicia una lectura lenta de la versión 1. Mientras llega, se cambia Café de $30 a $35 y se guarda: PUT y la recarga posterior confirman versión 2/$35. Al llegar la lectura antigua, `loadCatalog()` ya ha sustituido `catalog` y `catalogVersion` antes de que `editCatalog()` compruebe `editorRevision`. El editor conserva $35, pero el menú vuelve a $30/versión 1, con el mensaje «Ya puedes usar los nuevos precios». Reproducido ejecutando el módulo completo. El polling ya no recarga el catálogo cuando `catalogLoaded` es verdadero (`public/cashier.html:662`), de modo que no corrige esa vista por sí mismo. El servidor rechaza cobrar con la versión antigua; no observé un cobro por importe incorrecto. La prueba de lectura tardía solo comprueba la fila del editor (`test/cashier-certainty.test.js:337`).

  Arreglo: validar la vigencia de la lectura antes de modificar el catálogo compartido, impidiendo retroceder respecto de una versión ya confirmada. Añadir GET antiguo demorado → PUT correcto → GET nuevo correcto → GET antiguo resuelto, comprobando versión, precios del menú, editor y siguiente creación.

## NO VERIFICADO

- NO VERIFICADO: banco real, webhook productivo, infraestructura desplegada, Cognito y tema WooCommerce real. Se utilizaron DynamoDB Local y dobles del proveedor; no hubo acciones contra producción.
- NO VERIFICADO: voz con micrófono, ruido, lectores de pantalla, dispositivos físicos y matriz completa de navegadores/tamaños. La comprobación de navegador se limitó a la recuperación del QR; no se reutilizaron las capturas de aceptación como prueba independiente (`docs/changes/2026-12-11-visual-design-review/acceptance-h1b.md:19`).
- NO VERIFICADO: ejecución independiente del barrido de secretos. Se respetó el barrido automático ya autorizado y ejecutado que indica Diego; no se leyeron `.env*`, `*.local.md` ni credenciales, ni se sustituyó ese barrido por lecturas manuales.
- NO VERIFICADO: procedencia de las propuestas Qwen ni configuración efectiva del modelo en el lanzador; se recibió esa información en el encargo y no se inspeccionaron otras sesiones. Los resultados anteriores proceden de código y pruebas ejecutados en esta revisión.
