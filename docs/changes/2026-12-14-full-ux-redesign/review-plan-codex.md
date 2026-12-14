# Revisión fase 2 · plan de rediseño de UX

Revisor: Codex (GPT-6 · esfuerzo medium)
Fecha: 2026-12-14
Hash revisado: a276ea73ca4b2fbc08c869ac94c04c79a67046cc
esfuerzo: medium · P0/P1/P2: 0/1/2

## Veredicto

**Requiere corregir un P1 antes de aprobar el plan.** El hash calculado con `git hash-object candidate-plan.md` coincide con la entrada. La dirección y el alcance son razonables, pero la compuerta todavía no convierte toda la evidencia financiera exigida por la fase 1 en una condición comprobable por tanda.

Reglas y fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`; las tres entradas y los antecedentes pertinentes del 11-dic. El contrato exige conservar la decisión de pago en el servidor y la aprobación explícita de producción (`docs/agentes.md:14`, `docs/agentes.md:17`).

| Criterio de terminado | Evaluación del plan |
|---|---|
| Inventario, auditoría y evidencia de toda la solución | H0/H1 enumeran las superficies; H6 propone matriz y manifiesto. Falta hacer ejecutable H0 y ordenar su dependencia del inventario: P2-01 (`candidate-plan.md:18`, `candidate-plan.md:19`). |
| Dirección consistente y umbrales de accesibilidad | H2 define dirección y contraste; T1 aplica componentes; T5 revisa accesibilidad. La comprobación del render final queda incompleta: P2-02 (`candidate-plan.md:20`, `candidate-plan.md:25`). |
| Verificación y evidencia financiera por tanda | `verify`, humo y prueba de Diego están previstos; falta una matriz obligatoria del recorrido en ambas páginas: P1-01 (`candidate-plan.md:29`, `intent.md:19`). |
| Textos y significado del dinero | H2 protege las frases y rótulos requeridos. Para titular y monto, la prueba debe contrastar los valores visibles con la respuesta del servidor, además de comprobar presencia del texto (`candidate-plan.md:20`, `intent.md:20`). Incorporarlo en P1-01. |
| Cierre de hallazgos y defectos H5 | T2 aborda nombres largos y aviso junto al cobro; H6 exige evidencia o aplazamiento aceptado. La matriz debe conservar expresamente la prohibición de cerrar con P0/P1 abiertos (`candidate-plan.md:22`, `candidate-plan.md:26`, `intent.md:21`). |
| Reversa y versión de entrega | Se fijan base, SHA por tanda, disparadores, autorización, comprobación posterior y conservación de cobros. Se propone congelación y correspondencia de demo/video/instrucciones; falta la decisión de Diego, correctamente identificada como pendiente (`candidate-plan.md:30`, `candidate-plan.md:32`). |

La síntesis de fase 1 queda atendida en inventario y tratamiento de hallazgos; el modelo de amenaza corregido sigue en el intent (`synthesis.md:12`, `synthesis.md:13`, `intent.md:25`). El hallazgo sobre insuficiencia del humo no queda completamente cerrado: P1-01 (`synthesis.md:11`). El mapa hueco → hito → verificación que anuncia `synthesis.md:18` debe llevar estas comprobaciones al plan definitivo.

Las tandas T1–T5 separan componentes, caja, catálogo/reportes, pagador y acceso de manera defendible; no hay evidencia para exigir otra división de antemano. Sí hay una dependencia invertida H0/H1 y controles de render demasiado tardíos. Excluir backend, infraestructura, maqueta y WooCommerce respeta el intent (`candidate-plan.md:11`, `intent.md:30`, `intent.md:32`). La restricción de recursos está confirmada en `infra/stack.py:22`. La referencia a C20/C16 como reparación pendiente está desactualizada: los flags públicos ya existen y H1a los documenta como completados (`backend/router.py:139`, `docs/changes/2026-12-11-visual-design-review/plan.md:17`); no justifica ampliar el alcance al backend.

## Bloqueantes (P0/P1: escenario → arreglo)

**P1-01 · La compuerta permite avanzar sin demostrar el recorrido financiero completo en caja y pagador.**

**Escenario →** T1 cambia componentes y estados en ambas páginas, o T4 modifica QR y sello. La secuencia de autorización solo exige pruebas, humo, «capturas […] de los estados de dinero de la tanda» y prueba manual de la caja por Diego (`candidate-plan.md:21`, `candidate-plan.md:24`, `candidate-plan.md:29`). No fija una secuencia reproducible de creación → monto/titular → QR → confirmación → entrega única en ambas páginas, ni el resultado esperado que bloquea la tanda. H0 solo concreta escenarios de lista, nombres/importes largos, POST y reporte (`candidate-plan.md:18`). Se podría dar por verificada una tanda con capturas aisladas de pendiente/pagado y pruebas de DOM en verde, mientras un monto o una acción crítica queda tapado al renderizar, o el pagador conserva una invitación a pagar después de una incidencia. Es precisamente la brecha que `intent.md:19` y `synthesis.md:11` exigen cerrar. Las pruebas actuales usan elementos simulados sin layout (`test-support/cashier-page.mjs:14`, `test/pay.test.js:10`); su verde no la resuelve.

**Arreglo →** Añadir una matriz común obligatoria a cada tanda, vinculada al SHA revisado/desplegado, con comandos o pasos del fixture, entradas, esperado/observado y evidencia antes/evento/después. Exigir el recorrido básico en caja y pagador siempre, y vencido, tardío, duplicado, importe distinto, fallo de consulta, recuperación de creación incierta y respuestas fuera de orden según afectación, justificando cada exclusión. Ampliar el fixture para reproducirlos con el contrato real; verificar monto cobrado frente al total ilustrativo, titular proveniente del servidor y ausencia de una segunda entrega/creación ante repetición. Ejecutar la evidencia local sobre el candidato antes de autorizar producción y acreditar después qué parte se comprobó sobre el despliegue. Bloquear avance y activar la reversa si falla un resultado financiero; conservar la prueba de Diego. No se exige efectuar pagos bancarios reales para cada escenario simulado.

## Debería (P2)

**P2-01 · H0 tiene un comando inválido y depende de un artefacto que aparece en H1.** `node --test test-support/` trata el directorio como entrada y falla con `MODULE_NOT_FOUND` en Node v24.19.0; reproducido en scratch con el helper y las páginas actuales. Agregar `visual-fixture.mjs` al directorio no convierte esa ruta en una prueba. Además, H0 pide capturar cada estado del inventario y validar `inventario.md`, cuya elaboración asigna a H1 (`candidate-plan.md:18`, `candidate-plan.md:19`). **Arreglo:** separar inventario inicial → fixture/capturas → auditoría, y nombrar una prueba ejecutable en `test/` y el comando de arranque del servidor con puerto, selección de escenario y cierre. La prueba debe ejercitar respuestas y transiciones del fixture, no limitarse a importar un helper o comprobar que existe un archivo.

**P2-02 · Los umbrales de render necesitan validación después de aplicar cada tanda.** H2 promete «umbrales del intent comprobados por script», pero solo identifica pruebas de contraste/tokens y textos, antes de implementar el diseño. Las capturas a 360/390/430 px son de la línea base; la verificación posterior menciona únicamente 390 px y deja teclado y ampliación para T5 (`candidate-plan.md:18`, `candidate-plan.md:20`, `candidate-plan.md:25`, `candidate-plan.md:35`). Comparar tokens no demuestra contraste efectivo de cada combinación usada, objetivos táctiles ≥44 px, foco operable, redundancia al color ni ausencia de recortes con zoom (`intent.md:18`). **Arreglo:** identificar el script o protocolo manual y sus salidas para esos umbrales; aplicar la matriz a las superficies modificadas antes de desplegar cada tanda y al conjunto final, con 360/390/430 px y texto al 200 %. Vincular cada fallo a su ID. Así T1/T2 no esperan hasta T5 para descubrir que el componente ya desplegado impide leer o accionar un cobro.

## NO VERIFICADO

- Se ejecutaron en scratch `node --test test/cashier-certainty.test.js test/cashier-payment-states.test.js test/cashier-sale.test.js test/pay.test.js`: **73/73 pasan**. Acreditan la línea base de esas pruebas, no el futuro rediseño ni layout real.
- No se ejecutó `node --test && sh scripts/py-test.sh` completo ni el envoltorio `verify`. No hay implementación nueva que certificar; el script completo instala dependencias y genera archivos en `infra/` (`scripts/py-test.sh:26`, `scripts/py-test.sh:31`).
- No se ejecutaron las skills de auditoría, el futuro fixture, pruebas nuevas, emulador, pruebas físicas, Cognito real, micrófono, lectores de pantalla ni pagos reales. Esas comprobaciones son trabajo de los hitos; lo no comprobado no debe figurar como aprobado.
- No se consultó ni modificó producción, ni se corrió humo remoto, `cdk diff`, `cdk deploy`, merge o tag. Se confirmó que `1c17887` existe como commit local; no que coincida con el despliegue actual ni que una reversa haya sido ensayada. El empaquetado incluye backend y páginas (`infra/stack.py:25`): antes de aprobar cada despliegue/reversa, el diff debe confirmar que no cambia infraestructura ni recursos con estado, según `REVIEW.md:10`.
- La hora de congelación, las pruebas manuales de Diego y la versión final de demo/video/instrucciones siguen pendientes (`candidate-plan.md:29`, `candidate-plan.md:32`). La alineación de documentos de H6 es necesaria; `STATE.md` debe describir intención, sin copiar SHA, versión o hechos de despliegue (`CLAUDE.md:34`, `REVIEW.md:9`).
