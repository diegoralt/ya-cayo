Implementó: claude · Revisó: codex · gpt-6.1-sol/high
Fecha: 2026-12-12
Hash revisado: 8f8a5496e84df59365d001127425f967ddba3946
Base: 982fab348ed4632705b64e6597d9bd7e96993d78
Destino: main
esfuerzo: high · P0/P1/P2: 0/1/1

## Veredicto

**No aprobar todavía H1a:** la incertidumbre ya llega como 503 al pagador, pero una pestaña que había mostrado el QR continúa invitando a pagar durante ese fallo. Además, el filtro nuevo descarta el hecho conocido de un cobro registrado en caja.

Quinta ronda autorizada expresamente por Diego. Revisión independiente del diff completo solicitado; no abrí informes de revisiones anteriores ni modifiqué sus veredictos. El contenido de esos informes queda excluido de la lectura por instrucción expresa. No se cambiaron código, estado, ramas ni compuertas del repositorio.

**Entrada comprobada:** HEAD coincide con el hash revisado; `git merge-base <base> <head>` devuelve exactamente la base indicada, que también coincide con la referencia local `origin/main`. Hashes obtenidos con `git hash-object`: intent `5f690c6b5fec5dd89888e96534f624187c456386`; plan `db392fac8aefe055b047ef3dc4a67cf6ab4dc538`.

**Fuentes leídas:** `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` y `docs/agentes.md` desde la raíz; `docs/arranque.md`, `docs/contexto.md`, `infra/README.md`; intent, plan, síntesis y aceptación H1a de `docs/changes/2026-12-11-visual-design-review/`; `.claude/STATE.md`. También las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`, y las referencias globales de nombres técnicos, continuidad y contenido no confiable. Severidad según `intent.md:25`; alcance implementado según `plan.md:17` y su ajuste del pagador en `plan.md:46`. H1b–H5 no se exigen como implementados en esta ronda.

**Verificación propia:** copia de los archivos de HEAD necesarios para pruebas en scratch, sin copiar secretos ni informes históricos. `node --test` pasó; `sh scripts/py-test.sh` pasó con 156 pruebas de backend, 19 de infraestructura, pruebas PHP y síntesis CDK. El primer intento de Python falló por la caché de jsii fuera del área escribible; el reintento con permisos adicionales no pudo iniciarse. La ejecución posterior usó las cachés de jsii/npm dentro del scratch y completó el mismo script. Capacidad medida: pagador y tienda, cada uno 4 RCU / 1 WCU por llamada caliente; la proyección agregada pasa. `git diff --check` también pasó. Los dos casos siguientes se comprobaron adicionalmente con DynamoDB Local y FakePey.

## Bloqueantes

- P1 — **El 503 conserva la invitación a pagar de la respuesta anterior.** Evidencia: `public/pay.html:119`, `public/pay.html:124`, `public/pay.html:126`, `public/pay.html:131` y `public/pay.html:144`. Escenario reproducido: el pagador obtiene un 200 pendiente con QR, paga en el banco y la siguiente consulta a pey falla antes de registrar esa transacción. El handler devuelve correctamente 503 (`backend/router.py:203`), pero `load()` conserva `v` y `paint()` sigue calculando `k === 'waiting'`. El resultado observado durante el 503 es `title="Vas a pagar"`, `qrVisible=true`, `helpVisible=true`, `paymentHelpVisible=true`, con el texto «Escanea este QR…»; únicamente cambia el subtítulo del estado. Al recuperarse pey, el mismo handler confirma el pago y entonces oculta el QR. La advertencia «no vuelvas a pagar» convive, por tanto, con la invitación visible a escanear y confirmar otro pago cuando el primero ya ocurrió. Esto incumple el modelo de amenaza de `intent.md:25` y deja incompleto el tratamiento de incertidumbre del pagador de `plan.md:46`.

  **Arreglo:** mientras falle la consulta y no haya un hecho conocido de pago, incidencia o cobro en caja, mostrar un estado de verificación sin QR, ayuda para pagar ni título «Vas a pagar»; conservar importe, token y reconsulta del mismo cobro. Restaurar la invitación únicamente después de una respuesta correcta que permita pagar. Mantener los hechos confirmados ya conocidos.

  **Prueba que falta:** en la secuencia real backend→DOM, exigir que QR, ayuda y acordeón estén ocultos durante ambos 503, y verificar su recuperación tanto a pendiente como a confirmado. `backend/tests/pay-response-fixture.mjs:39` comprueba advertencia, sello e importe, pero omite esas prohibiciones; `test/pay.test.js:231` incluso exige conservar el QR visible cuando el reloj no terminó. Mi comprobación adicional falló justamente al exigir `qrVisible === false` tras el 503. Reproductores conservados en scratch: `/private/var/folders/h9/_5zvnbmn2rn3v2x46vb2_5r80000gn/T/yacayo-review-8f8a549-mn4qv37s/review_probe.py` y `review_probe.mjs`. Corrección acotada al render y sus regresiones, realizable antes del 15-dic.

## Debería

- P2 — **Preservar también `paidAtCounter` cuando falla pey.** Evidencia: `backend/router.py:203`. El filtro nuevo reconoce como hechos conocidos `paid`/`delivered` y las cuatro incidencias, pero omite el registro manual que `_public()` ya expone en `backend/router.py:136`. Reproduje crear un QR → registrar efectivo por `/api/orders/:id/manual` → leer `200, paidAtCounter=true` → provocar fallo de pey al vencer el lease: la misma lectura devuelve 503, aunque `manual_method="cash"` sigue almacenado. Quien abre el enlace en ese momento pierde el aviso «Este cobro se registró en caja» y recibe el estado genérico de fallo de conexión (`public/pay.html:106`). No se pierde el registro en BD, pero la disponibilidad de un hecho local conocido queda innecesariamente supeditada a pey, contrario a la conservación de hechos de `plan.md:46`.

  **Arreglo y prueba:** permitir la respuesta pública con `paidAtCounter=true` incluso con `PENDREC`, manteniendo QR nulo y sin sello de pago CoDi; agregar el caso manual sin transacción extra, con apertura durante el fallo y lectura repetida dentro del lease. La prueba de hechos conocidos solo recorre pago válido e importe distinto (`backend/tests/test_public_flags.py:265`); el caso manual existente lleva `extra`, que evita el filtro por otro motivo (`backend/tests/test_public_flags.py:143`). Corrección y regresión acotadas, realizables antes del 15-dic.

## NO VERIFICADO

- Render real de esta implementación a 390 px, foco, tamaños táctiles y QR bancario escaneable. Las comprobaciones del pagador ejecutaron su script real sobre elementos DOM simulados; no acreditan composición visual.
- Pagos reales, transporte con pey, webhook en producción, WordPress/WooCommerce con su tema y su BD reales. La suite integra respuestas del backend con dobles de pey/WordPress y DynamoDB Local; no sustituye esas comprobaciones.
- Cognito desplegado, correo, micrófono y lectores de pantalla; tampoco el cierre de H1b–H5. Están fuera de la implementación H1a presentada.
- Barrido real de secretos: no lo repetí ni leí `.env*` o `*.local.md` manualmente. Su ejecución autorizada por el coordinador es un antecedente del encargo, no una comprobación propia de esta revisión. Las pruebas automáticas del barrido usan sus propios datos sintéticos en scratch.
- Actualidad del remoto después de la referencia local `origin/main`; se confirmó el merge-base solicitado sin fetch ni publicación. No se accedió a producción.
