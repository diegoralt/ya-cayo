# Aceptación local de H1a · contrato y pagador/tienda

Fecha: 12-dic-2026. Alcance: H1a de `plan.md`; no cierra H1b, H2, H3, H4 ni la evidencia visual de H5. Propuestas de código y pruebas generadas con Qwen local (`tmax-9b`, familia Qwen35, y `qwen2.5-coder:7b`); integración, adaptación de las pruebas a los helpers reales y verificación por Codex.

## Resultado observado

`sh ~/.claude/bin/verify` ejecutó `node --test && sh scripts/py-test.sh`: **61 pruebas JavaScript, 154 del backend y 19 de infraestructura, todas en verde**. El mismo procedimiento ejecutó el plugin PHP en Docker y `cdk synth`, también correctos. Sin AWS ni pagos reales.

| ID / escenario | Resultado esperado | Observado / evidencia |
|---|---|---|
| C20 · contrato por token | Solo las claves públicas permitidas; banderas booleanas, sin transacciones ni identificadores internos nuevos | Pruebas HTTP de `backend/tests/test_public_flags.py`: pendiente, importe distinto, duplicado, pendiente con importe distinto y tardío, efectivo con pago extra, entregado con duplicado y pago válido con varias incidencias |
| C20 · pendiente con incidencia | Sin sello ni QR ni ayuda para pagar otra vez; aviso de revisión | `test/pay.test.js`: matriz de invalid/late/duplicate/extra, aviso de no repetir el pago |
| C20 · confirmado con incidencia | Conservar confirmación y mostrar cada incidencia | `test/pay.test.js`: paid/delivered con cada bandera y paid con las cuatro; sin QR ni invitación a pagar |
| C16 · tienda | Una incidencia sola no completa el pedido; un pago válido mantiene su transacción y se aplica una vez | `backend/tests/test_store.py` y `wordpress/tests/plugin-test.php`: revisión independiente del estado, confirmación válida con revisión, renovación impedida tras vencer con un pago tardío conocido |
| C16 · consulta fallida o ajena | Reconsultar sin botón de pago ni afirmación de ausencia de pago | PHP: red, 429, 500, 503 y clave de pedido distinta; posterior recuperación con pago válido y una sola aplicación |
| C02 · cero local | Ocultar QR sin alterar el estado financiero del servidor | Prueba DOM con expiresAt pasado y sin expired del servidor: mensaje de consulta y advertencia de no repetir |
| C04 · QR ausente o roto | Aviso y recuperación del mismo token; ningún cobro nuevo | Pruebas DOM de imagen ausente y onerror real; secuencia automatizada de onerror → polling → clic en recuperación: tres GET al mismo token, ninguno crea una orden. Al retirar el manejador solo en un scratch, la prueba nueva falla |
| S03 / R05 · vencido | Título de cobro vencido, sin QR ni acordeón CoDi | Pruebas DOM de vencimiento; prueba de 404 oculta tarjeta, sello y acordeón y detiene consultas |
| C05 / C08 / V03 | Copy para cualquier canal, explicar otro celular y avisar nueva pestaña | Texto del pagador y prueba de ayuda: negocio en lugar de mostrador; paso 3 corregido; enlace externo rotulado |

## Arreglo de la tercera ronda

La prueba nueva de `backend/tests/test_store.py` reproduce el fallo real de pey, transmite las respuestas reales de `store.handle()` al plugin por `wordpress/tests/store-response-test.php` y verifica fallo → fallo dentro del lease → recuperación → confirmación repetida. Durante el fallo no aparece «Pagar con CoDi»; al recuperar se aplica el mismo pago una sola vez y no se crea otro QR. WordPress y pey son dobles locales; no se probó transporte HTTP real ni un banco.

`store.status()` reutiliza la marca existente `PENDREC#<id>` para devolver 503 si no hay confirmación ni incidencia conocida y la reconciliación sigue pendiente. Un pago válido o una incidencia conocida conservan sus hechos. Se cubren también el fallo originado por otro lector y el respeto del lease compartido. La ruta de estado caliente pasa de 3 a 4 RCU y conserva 1 WCU por llamada; la prueba de capacidad sigue bajo el presupuesto aprovisionado, sin cambiar sus límites ni hacer llamadas extra a pey.

El pagador conserva «si ya pagaste, no vuelvas a pagar» tras una respuesta correcta seguida de un fallo de red, tanto esperando como al terminar el reloj. Las dos pruebas recorren respuesta → fallo → recuperación, conservando el importe y los GET al mismo token.

El código de esta corrección pasó la verificación local, pero su cierre independiente está **PENDIENTE**: el flujo global limita a tres rondas y el P1 apareció en la tercera. Hace falta autorización de Diego para una revisión adicional, además de resolver el barrido previo al push.

## Límites y siguiente verificación

**NO VERIFICADO:** render en navegador a 390 px de esta implementación, secuencias visuales de H5, QR real escaneable, tema real de WooCommerce, Cognito desplegado/correo recibido, voz y lectores de pantalla. Las pruebas DOM usan elementos simulados; no acreditan composición, foco o tamaño táctil. El ajuste visual y los estados de red con plazos siguen en H2/H3.

**Barrido automático autorizado:** Diego permitió exclusivamente su lectura interna, sin mostrar valores ni abrir archivos manualmente. `sh scripts/secrets-sweep.sh` terminó sin hallazgos en árbol e historial. Debe repetirse antes del push después del último commit. Las capturas continúan excluidas localmente.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, intent, plan, síntesis y revisión del plan de esta carpeta; secciones «Revisión cruzada» y «Modelo y esfuerzo» de la referencia global. Se preservó el registro de la sesión anterior, sin reanudarla.


## Arreglo de la cuarta ronda

`backend/router.py` extiende la protección `PENDREC` al pagador público. La regresión en `backend/tests/test_public_flags.py` alimenta `backend/tests/pay-response-fixture.mjs` con respuestas reales del handler; el fixture ejecuta el script de `public/pay.html` sin sustituir su lógica. Comprueba pendiente → 503 → 503 durante el lease → pago confirmado → confirmación repetida, mismo token y un solo QR; también un primer acceso con 503, sin ayuda de pago visible. Otra prueba conserva confirmaciones e incidencias conocidas cuando pey falla después. La prueba de mutación falla al retirar el arreglo solo en scratch.

Son pruebas con DynamoDB Local, FakePey y DOM simulado, sin pago bancario ni comprobación visual real. El P1 de cuarta ronda está corregido localmente; su cierre independiente sigue pendiente de autorización para otra ronda. No se ha habilitado la publicación mediante cambios al informe histórico.


**Capacidad del arreglo público:** la lectura consistente de `PENDREC` añade 1 RCU al pagador (4 RCU / 1 WCU por consulta caliente). El polling pasa de 4 a 5 segundos para conservar la tabla de 10 RCU / 10 WCU; no se reduce la consistencia ni se amplía infraestructura. La prueba usa el intervalo real del HTML en la proyección y conserva el límite global: con 50 órdenes, dos cajas y tres pagadores, 9.6 RCU/s y 9.5 WCU/s. El techo por llamada documenta el coste medido nuevo; no sustituye la comprobación agregada. La confirmación automática puede tardar hasta un segundo más entre consultas.

Verificación final de esta corrección: `sh ~/.claude/bin/verify` correcto, con 61 pruebas JavaScript, 156 de backend, 19 de infraestructura, PHP y síntesis CDK. El barrido autorizado se repetirá sobre el commit final antes de publicar.


## Arreglo de la quinta ronda

Se añade `uncertain` al pagador: durante una consulta fallida sin hechos conocidos desaparecen el QR y ambas ayudas para pagar y cambia el título a «Verificando el cobro», manteniendo importe y token. Dos secuencias reales backend→DOM comprueban pendiente → 503 → 503 dentro del lease → recuperación a pendiente o a confirmado. Se comprueba también que los hechos de pago, incidencia y registro en caja se conservan cuando falla una consulta posterior.

La ruta pública mantiene `paidAtCounter` aunque pey falle; la regresión de efectivo verifica 200 con banderas falsas y QR nulo, incluyendo la lectura repetida dentro del lease. Las mutaciones que eliminan el estado incierto del frontend o la conservación del registro manual en el backend hacen fallar sus respectivas pruebas.

El informe de quinta ronda se conserva sin alterar. El arreglo local no constituye una aprobación independiente ni habilita publicar; otra ronda requiere una nueva excepción al límite global.

Verificación final de los arreglos de quinta ronda: `sh ~/.claude/bin/verify` correcto, con 62 pruebas JavaScript, 158 de backend, 19 de infraestructura, PHP y síntesis CDK; capacidad dentro de 10 RCU / 10 WCU sin ajustes nuevos.
