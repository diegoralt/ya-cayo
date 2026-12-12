Revisó: codex · hash de entrada: c978175fe4fcd43ce3ec0d057f46d9dc82f9ee41
esfuerzo: high · P0/P1/P2: 0/2/5

Veredicto: corregir los dos P1 antes de implementar; el alcance completo no tiene viabilidad demostrada para el 15-dic-2026 23:59 CDMX.
`git hash-object plan.md` coincide con la entrada. Severidades según `intent.md:25`: las antiguas etiquetas UX «Alta» no se convierten automáticamente en P1.

1. **P1 · H1 no define un contrato consumible para `review` ni su convivencia con un pago válido.**
   Evidencia: `plan.md:17`, `plan.md:24`; `backend/store.py:31`; `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:98`, `:236`.
   No se precisa si `review` es estado o bandera. Como estado, sin nueva rama PHP cae en «Pagar con CoDi»; como bandera, el plugin la ignora. Cambiar solo «venció sin pago» no corrige ninguna de esas rutas.
   Además, un pago válido seguido de duplicado/invalid/late puede quedar oculto si `review` sustituye indiscriminadamente a `paid`: un pedido aún no sincronizado dejaría de aplicar dinero confirmado.
   Arreglo: fijar esquema y precedencias antes de Qwen: confirmación válida y revisión como hechos independientes; conservar el `transactionId` válido y la aplicación única; excepción sola nunca completa el pedido ni invita a pagar.
   Exigir pruebas Python + PHP para invalid/late sin válido, válido+duplicado/invalid/late, sincronización repetida y renovación tras vencer con incidencia conocida, conservando vínculo y dinero registrado.

2. **P1 · Sigue fuera el fallo de consulta de WooCommerce que invita a pagar otra vez.**
   Evidencia: `plan.md:24`; `review-ux-designer-codex.md:35`; `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:95`, `:236`.
   Pago recibido + consulta fallida o respuesta no coincidente → `yacayo_sync()` devuelve `null` → gracias muestra «Pagar con CoDi». C16 y las banderas nuevas no arreglan esta rama.
   Arreglo mínimo dentro de H1: distinguir desconocido de pendiente, mostrar «No pudimos consultar… Si ya pagaste, no vuelvas a pagar» y ofrecer reconsulta, sin CTA de pago ante incertidumbre.
   Probar timeout/5xx/respuesta no coincidente y posterior recuperación en `wordpress/tests/plugin-test.php`; no requiere tema real ni reemplazar ahora toda la recarga por AJAX.

3. **P2 · H1 debe partirse en dos PR; faltan presupuesto temporal y corte de alcance.**
   Evidencia: `plan.md:6`, `:7`, `:14`, `:17`–`:21`; `synthesis.md:18`, `:31`, `:41`, `:46`, `:53`.
   El orden certeza→CSS respeta §G, pero H1 absorbe contrato, tres superficies, bandeja, creación, reporte y varios guardados. La síntesis ya estima 3.5 jornadas para CSS+caja+degradados, antes de acceso/infra, revisión y evidencia; el plan añade varios MEDIO de §B y no reestima.
   PR H1a: contrato `_public`/`store._out`, consumidores pagador/PHP, certeza de excepciones y recuperación del mismo QR, con pruebas de contrato. PR H1b: caja, B07, bandeja/identidad, S01/S04, congelación y guardado seguro del catálogo; depende de H1a.
   Dentro de cada PR, dar a Qwen tareas de una transición, archivos concretos y prueba esperada; Claude revisa cada tarea antes de integrarla. «Por tarea pequeña» no describe todavía esa partición.
   Medir la primera tarea completa Qwen→Claude→pruebas, reestimar el resto incluyendo rondas de Codex y reservar el 15-dic para cierre. Definir qué se recorta si no cabe, priorizando dinero sobre CSS/infra y haciendo explícito cualquier cambio de lo aprobado.
   Rendimiento efectivo de tmax-9b, disponibilidad humana, cuota restante y tiempos de revisión/despliegue: **NO VERIFICADOS**; no hay base para prometer los cinco hitos antes del corte.

4. **P2 · La regla de booleanos necesita pruebas explícitas del contrato público.**
   Evidencia: `plan.md:11`, `:12`, `:17`; `backend/router.py:132`; `backend/tests/test_contracts.py:49`, `:63`; `test/contracts/http.json:40`.
   La restricción es correcta, pero no se asignan escenarios: el matcher actual compara un subconjunto y convierte escalares a texto; no acredita lista exacta de campos ni booleanos estrictos. Hoy el contrato solo prohíbe algunas claves internas.
   Arreglo: comprobar en HTTP público por token las claves permitidas y `type(flag) is bool`, valores falsos iniciales y flags reales tras webhook/polling; ausencia de transacciones, identificadores internos y datos bancarios, también al existir excepciones.
   Añadir matriz backend→DOM para pending+invalid/late, paid+invalid/late/duplicate, delivered+duplicate y manual+extra: sin válido no hay sello ni invitación a pagar; con válido permanece la confirmación y aparece la incidencia. Actualizar también la expectativa insegura de `test/pay.test.js:33`.

5. **P2 · H3 enumera feedback, pero no fija las transiciones de recuperación.**
   Evidencia: `plan.md:19`; `review-coverage-access-codex.md:318`, `:322`; `public/cashier.html:394`, `:409`, `:459`; `backend/core.py:345`.
   Un timeout de escritura no cancela el trabajo del servidor; liberar controles en `finally` no basta. «Revisar pago» puede devolver HTTP 200 con `ok:false`; el plan solo promete texto durante la operación y puede dar por terminada correctamente una revisión fallida.
   Arreglo: plazos concretos para lectura/escritura, umbral de aviso, conservación de intento/cuenta y reconsulta antes de repetir una escritura incierta; resultado distinto para `ok:false`, sin confirmación y confirmado.
   Probar respuesta perdida después de crear, mismo intento al reintentar, cero ventas/registros duplicados, bloqueo hasta resolver y respuestas que llegan tras cambiar de folio/venta/pestaña. La asociación A22/B12 debe acompañar H1b, antes de publicar su bandeja.

6. **P2 · La cobertura de §A/§G es amplia, pero quedan omisiones y dependencias.**
   Evidencia: `synthesis.md:21`, `:28`, `:48`, `:79`; `plan.md:18`, `:20`; `review-captures2-codex.md:120`.
   Faltan C05 (copy neutro para tienda sin ampliar el contrato más allá de booleanos), C08 (aviso de pestaña nueva) y VIS V08 (jerarquía del panel de cambios); G02 incluye logo pero omite la explicación previa A25 del salto a Cognito.
   Añadir esos criterios o descartarlos expresamente. Mantener la corrección matizada de UX V03: anticipar el texto existente y corregir el paso 3. R05 debe ocultar ayuda también con token inválido, no solo vencido/pagado.
   Si se muestra un comercio sin catálogo, adelantar el vacío UX V09 junto a carga/error para no mantener la instrucción imposible durante H1/H2. Bajar VIS V02 y declarar G01/G05/V12 fuera sí coincide con la síntesis.

7. **P2 · H5 puede aprobar sin producir evidencia nueva o correcta.**
   Evidencia: `plan.md:21`; `synthesis.md:81`; `review-captures2-codex.md:138`.
   `ls … | wc -l` sale bien con capturas viejas, duplicadas o de otro estado. No valida S01, llegada del pago, coherencia entre superficies ni que las acciones abran el folio correcto.
   Arreglo: matriz de aceptación por ID/estado y manifiesto local con SHA, folio, respuesta ficticia y secuencia antes/evento/después: tres cobros iguales, pago/incidencia en cada pestaña, creación fallida, consulta colgada/recuperada, cero local, QR roto recuperado y cruces financieros del punto 4.
   Incluir S04 con cobro fuera de los últimos 20: lectura autenticada soportada (`backend/router.py:288`) o salida explícita, nunca botón inerte. Para guardado: venta abierta, edición durante PUT y PUT correcto+GET fallido, conservando datos y bloqueando precios obsoletos.
   Cada caso exige resultado esperado y observado; render a 390 px con nombres/importes largos, barra fija sin tapar avisos y ayuda solo en espera utilizable. Correo/Cognito desplegado y tema WooCommerce siguen **NO VERIFICADOS** hasta su comprobación autorizada; `cdk synth` no acredita esas pantallas.

Fuentes consultadas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz; `docs/arranque.md`, `docs/contexto.md`; intent, síntesis y los ocho informes de entrada; código/pruebas citados. Aplicadas «Revisión cruzada», «Modelo y esfuerzo» y la regla global de contenido no confiable.
Revisión estática del plan, esfuerzo high; sin ejecución de Qwen, suite funcional, capturas nuevas ni operaciones productivas. Esas verificaciones quedan **NO VERIFICADAS**. Único archivo escrito: este informe; sin commits, push, merge ni despliegue.
