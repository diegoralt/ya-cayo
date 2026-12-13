# H1b · certeza en caja

Se implementa el hito aprobado de `plan.md`, con propuestas de Qwen local (`qwen2.5-coder:7b` y `tmax-9b`, familia Qwen35), revisadas e integradas por Codex. Las adaptaciones de las pruebas enlazan las propuestas con las funciones, respuestas y nodos reales. Se descartaron propuestas que inventaban APIs o simulaban el resultado en lugar de ejecutar el módulo.

## Comportamiento

- Los pagos confirmados conservan sus incidencias; los registros manuales permanecen sin verificar. La bandeja con folio permanece en las tres pestañas y los cobros iguales muestran concepto y folio.
- El QR roto se recupera consultando el mismo cobro; no se crea otro. La caja recibe `checking` cuando falla la consulta bancaria, oculta el QR y no invita a cobrar otra vez. Conserva los hechos y versiones más recientes del servidor.
- La creación bloquea las cuatro vías de edición/envío y conserva el intento en caso de fallo. El error controlado aparece dentro de la barra fija. Los avisos pertenecen al folio, versión y venta que los originaron. La voz anuncia el resultado recibido y no deduce éxito de un error oculto al navegar.
- Las excepciones del reporte abren el folio mediante GET incluso fuera de los recientes. Si no se puede abrir, hay aviso explícito; una respuesta tardía no cambia la selección posterior.
- El catálogo no se guarda con una cuenta abierta. El editor queda congelado durante el guardado; después de PUT correcto y GET fallido solo se reintenta GET. Los conflictos y las lecturas tardías conservan la edición. El éxito se muestra fuera del panel. El catálogo vacío ofrece ir a Productos y no se vuelve a cargar en cada polling.

## Capacidad y evidencia

Se conserva el contrato público de H1a. El campo privado de caja reutiliza `PENDREC` y solo requiere lectura fuerte para cobros vivos sin hechos conocidos. El polling de caja pasa a 3 s: las pruebas de capacidad miden 9 RCU/4 WCU por consulta caliente con 20 y 50 órdenes, conservando los límites existentes y el presupuesto conjunto de 10/10.

`test/cashier-payment-states.test.js` ejecuta el render y handlers reales para confirmaciones, incidencias y recuperación del mismo QR. `test/cashier-sale.test.js` cubre los cuatro métodos con POST demorado. `test/cashier-certainty.test.js` y `test-support/cashier-page.mjs` ejecutan el módulo completo para bandeja, selección, mensajes tardíos, catálogo, creación y reportes. `backend/tests/test_cashier_certainty.py` entrega respuestas reales del handler al mismo módulo mediante `cashier-response-fixture.mjs`, incluida la recuperación desde fallo de consulta a pendiente o pagado.

La aceptación visual y los límites están en `acceptance-h1b.md`. La revisión independiente de este hito debe realizarse sobre su propio commit y base, sin reutilizar el veredicto de H1a.

## Correcciones de revisión · primera ronda

Se aceptaron los tres hallazgos. Un contador de observaciones descarta listados iniciados antes de aplicar el resultado de una acción, incluida la incertidumbre sin cambio de versión financiera. Las lecturas de catálogo no pueden retroceder sobre una versión confirmada. Reintentar el QR fuerza la asignación de la misma imagen y conserva la salida de recuperación hasta `load`; un nuevo `error` la mantiene visible. Se identifica también el propietario de la imagen al cambiar de folio.

La prueba concurrente completa está en `backend/tests/test_cashier_certainty.py` y `cashier-concurrent-response-fixture.mjs`. Las regresiones de imagen y catálogo están en `test/cashier-certainty.test.js`. Las tres fallan al retirar sus respectivos arreglos. Verificación posterior: 98 JS, 163 backend, 19 infraestructura, PHP y CDK. Revisión de las correcciones pendiente sobre el nuevo commit.

## Correcciones de revisión · segunda ronda

Se aceptaron los dos P1 y el P2 de `review-h1b-round2-codex.md`. Las observaciones de una acción se comparan contra el estado actual, sin depender de la referencia capturada antes de la petición. El contador distingue la versión financiera de la vigencia de una consulta; un éxito antiguo no quita una incertidumbre conocida después. Una respuesta 409 conserva el cobro confirmado que entrega el servidor, con control de folio y versión, y repinta antes de esperar otra consulta.

La recarga de imagen conserva por folio la necesidad de asignar `src`, tanto al navegar durante el GET como durante la decodificación; consume esa necesidad cuando empieza una carga real. La confirmación sigue dependiendo del servidor. Las pruebas de doble de DOM incorporan versiones financieras iguales a las del contrato real; una confirmación nueva aumenta `ver`.

Se extendió la secuencia real backend→DOM para ambos órdenes entre listado y acción, y se añadió el rechazo manual 409 con pago bancario ya confirmado. Las regresiones de DOM cubren éxito antiguo tras incertidumbre y las dos fases de navegación durante recarga. Se ejecutaron cinco mutaciones de referencia, respuesta de error, recarga diferida, carga activa y barrera de observación: las regresiones detectaron las cinco. El archivo fue restaurado antes de verificar. La tercera revisión debe confirmar el commit corregido; estos resultados no sustituyen su veredicto.
