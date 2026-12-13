Implementó: claude · Revisó: codex · gpt-6.1-sol/high
Fecha: 2026-12-12
Hash revisado: 0b84b31de595b5daf62720762e703acfc71e7932
Base: a3a02527981369b47eee9e1bcd49341180bb6ced
Destino: main
esfuerzo: high · P0/P1/P2: 0/2/1

## Veredicto

No aprobable: dos P1 abiertos y un P2. Las correcciones concretas de esta ronda funcionan en sus secuencias probadas, pero quedan otras transiciones que muestran un QR pese a una respuesta posterior de incertidumbre o de pago confirmado, y una recarga puede quedarse bloqueada al navegar.

Confirmé HEAD, `origin/main` y merge-base: coinciden con los hashes del encabezado. Revisé el diff de tres puntos, excluyendo los informes anteriores por instrucción expresa. Leí desde la raíz `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md` y los cuatro documentos pedidos del cambio; apliqué «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Severidad conforme al modelo de amenaza de `intent.md:25`; los timeouts de H3 quedan fuera.

Hashes de los documentos de entrada comprobados con `git hash-object`: `intent.md` = `5f690c6b5fec5dd89888e96534f624187c456386`; `plan.md` = `b539a97326c9eaa70057b748ddbc809ac780f6c8`; `progress-h1b.md` = `48d169aa474cc6c6eaeef9140bfec629cf8dfddd`; `acceptance-h1b.md` = `57512630f986d7f263d9ff73dd3b315cfb338424`. No se proporcionaron hashes individuales para compararlos.

Comprobaciones independientes en `/private/tmp/h1b-independent-d0giukhs`, exportado del HEAD sin archivos de entorno, documentos locales ni informes anteriores:

- `node --test && sh scripts/py-test.sh`: 98 JS, 163 backend, 19 infraestructura, PHP y síntesis CDK correctos. Cachés JSII y npm dirigidas al scratch. Registros: `js-test.log` y `py-test.log` en ese directorio.
- El listado iniciado antes de la respuesta de una acción ya no restaura el QR después de ella. La recuperación válida posterior sí lo restaura, sin crear otro cobro. Comprobado con DynamoDB Local, handler real y módulo completo de caja: `backend/tests/test_cashier_certainty.py:168` y `backend/tests/cashier-concurrent-response-fixture.mjs:20`. Retirar en scratch la guarda de `public/cashier.html:682` hace fallar esa regresión.
- El mismo PNG se reasigna, el aviso permanece hasta `load` y otro `error` mantiene la salida habilitada, también antes de recibir `load`: `public/cashier.html:445`, `public/cashier.html:610`, `test/cashier-certainty.test.js:365`. Retirar la invalidación de la imagen hace fallar la regresión por una sola asignación de `src` en vez de dos.
- El catálogo conserva versión y precios nuevos ante una respuesta antigua: `public/cashier.html:919`, `test/cashier-certainty.test.js:389`. Retirar la comparación de versiones hace fallar esa regresión. Las tres mutaciones se restauraron y se compararon con el HEAD.
- Capacidad medida: caja caliente 9 RCU/4 WCU por llamada con 20 y 50 órdenes; a 3 s, la proyección de 50 órdenes es 6.7 RCU/s y 2.43 WCU/s para un comercio, 9.6/4.17 para dos, dentro de 10/10 bajo la carga modelada en `backend/tests/test_capacity.py:165`.
- Las pruebas existentes ejercitan incidencias junto a pagos confirmados, bandeja en las tres pestañas, folios iguales, bloqueo de las cuatro vías de creación, errores controlados, navegación histórica y catálogo abierto/concurrente. No cubren los tres escenarios siguientes. Añadí únicamente en scratch `independent-regressions.test.mjs`: sus tres pruebas fallan con el HEAD sin modificar; salida en `independent-regressions.log`.

## Bloqueantes

- P1 — Un listado que termina durante la acción impide aplicar su posterior incertidumbre. Evidencia: `public/cashier.html:328`, `public/cashier.html:550` y `public/cashier.html:683`. Entrada: abrir un cobro pendiente; iniciar «Revisar pago»; dejar que termine un polling mientras el POST sigue pendiente; recibir después `{ok:false, order:{checking:true, ver:1}}`. El polling sustituyó la referencia `before` por otro objeto de la misma versión. `replaceOrder` rechaza la respuesta de la acción porque no coincide la referencia ni aumenta `ver`. Resultado: aun repintando, el estado local conserva `checking:false` y el QR visible, junto al aviso de consulta fallida, hasta que responda otra lectura. El contador añadido solo descarta listados todavía pendientes y no resuelve este orden. Lo reproduje con respuestas reales del handler y versiones `1 → 1 → 1`; la primera prueba independiente falla `false !== true`. Arreglo: ordenar las observaciones también al aplicar la respuesta de la acción, aceptar su incertidumbre con igual versión financiera frente a una referencia renovada, conservar versiones financieras superiores y repintar al aplicarla. Añadir esta intercalación y su recuperación válida a la regresión backend→DOM. No depende de introducir timeouts.

- P1 — Se descarta el pago confirmado que acompaña un 409 al registrar efectivo. Evidencia: `public/cashier.html:262`, `public/cashier.html:552`; contrato real en `backend/router.py:303` y `backend/router.py:306`. Entrada: mostrar un QR pendiente; el pagador paga por CoDi; pulsar registro en efectivo antes del siguiente polling. El handler reconcilia, detecta el pago y devuelve 409 con `order.status='paid'` y versión superior. `api()` conserva ese `order` en la excepción, pero `runOrderAction` lo descarta. Resultado: la caja sigue en pendiente, sin sello y con QR para pagar, aunque el servidor ya confirmó el pago. Persiste si el listado posterior devuelve una observación antigua; no hace falta que expire ningún plazo. Reproducción con el 409 real del handler: segunda prueba independiente falla `'pending' !== 'paid'`. Arreglo: conservar y aplicar el `order` del error cuando corresponda al folio, con las mismas reglas de versión y observación; repintarlo antes de reconsultar y evitar que una lectura antigua lo rebaje. Añadir la carrera pago CoDi → registro manual rechazado → listado antiguo → recuperación.

## Debería

- P2 — Cambiar de folio durante la recarga puede dejar el QR sin salida operativa. Evidencia: `public/cashier.html:458`, `public/cashier.html:459`, `public/cashier.html:623` y `public/cashier.html:633`. Entrada: error de imagen en #1; reintentar su GET; abrir #2 ya pagado antes de recibirlo; completar el GET con el mismo PNG; volver a #1. Se añade #1 a `qrLoading`, pero no se invalida su imagen porque ya no está seleccionado. Como #2 no asigna imagen, `dataset.s` y `dataset.orderId` siguen siendo los de #1. Al volver, no se asigna `src`, no habrá un nuevo `load/error` y «Cargando QR…» permanece deshabilitado. La tercera prueba independiente comprueba que no se inicia ninguna carga ni se habilita recuperación. Arreglo: conservar la necesidad de recargar por folio y consumirla cuando realmente se asigne `src`, o liberar la espera y permitir reintentar al volver; probar navegación a un cobro sin imagen durante el GET.

## NO VERIFICADO

- Render visual en navegador, 390 px, barra fija, carga/decodificación real del PNG y eventos reales al navegar: las reproducciones de esta revisión ejecutan el módulo completo con DOM simulado. No validé las capturas ni adopté como prueba las afirmaciones de `acceptance-h1b.md:7` y `acceptance-h1b.md:32`.
- Pago bancario real, producción, Cognito desplegado, WooCommerce con tema real, micrófono físico y lectores de pantalla. Las pruebas usan proveedor falso, DynamoDB Local y dobles de WordPress.
- El barrido automático de secretos fue declarado previamente ejecutado por el encargo; no lo repetí ni lo sustituí por lecturas manuales. No leí `.env*`, `*.local.md` ni secretos.
- Procedencia de las propuestas de Qwen y ejecución de las herramientas del coordinador: no auditadas; la evaluación se basa en el código y pruebas comprobados, no en esa atribución.
