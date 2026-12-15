# Verificación de cierre · fase 2

Revisor: Codex · GPT-6  
Fecha: 2026-12-15 (CDMX)  
Hash revisado: 15f21400922440dd406647acd22926bcbcfe775c  
esfuerzo: medium · P0/P1/P2: 0/2/1

`git hash-object candidate-plan.md` coincide con el hash recibido. Verificación limitada a los dos P1 y tres P2 de `review-plan-codex.md`; no se reabre el alcance. Leí `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, los pasajes pertinentes de `docs/contexto.md`, las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`, y `intent.md`, `synthesis.md`, el informe anterior y el plan v2. Las citas del cambio son relativas a esta carpeta; las demás, a la raíz del repo.

## Veredicto

**Cierre parcial: siguen abiertos dos P1 y un P2.** No identifiqué otro P0/P1 creado por los arreglos dentro del alcance comprobado.

| Hallazgo original | Estado en v2 | Evidencia |
|---|---|---|
| P1-1 · Expansión y repintados | Parcial; abierto | Persiste el tamaño y se recupera el foco, pero el prefijo por posición todavía puede ocultar filas mostradas ante inserciones (`candidate-plan.md:12`, `candidate-plan.md:13`). |
| P1-2 · Aceptación de pagos por revisar | Parcial; abierto | Añade matriz, recorridos y datos, pero siete pagos por revisar no ejercitan un segundo bloque de ocho (`candidate-plan.md:18`, `candidate-plan.md:19`). |
| P2-1 · Guardado de productos ocultos | Resuelto en el plan | Conserva filas, separa controles y exige PUT completo de 18 productos con IDs/precios, cantidades/total y dictado/foto fuera del primer bloque (`candidate-plan.md:15`, `candidate-plan.md:19`, `candidate-plan.md:28`). |
| P2-2 · Accesibilidad y alcance físico | Parcial; abierto | Define nombre, foco, teclado, bloque de ocho y comprobaciones en pantalla pequeña/zoom; introduce desplazamiento interno de la hoja, contrario al criterio vigente (`candidate-plan.md:8`, `candidate-plan.md:20`, `candidate-plan.md:21`; `intent.md:18`). |
| P2-3 · Calendario y corte | Resuelto en el plan | Separa hitos, revisión previa y revisión del PR/checks; fija SHA revisado a las 14:30, publicación/humo a las 15:30, límite de las 16:00 y reversa. Distingue ASK de evidencia de despliegue (`candidate-plan.md:30`, `candidate-plan.md:33`). |

## Hallazgos abiertos

1. **P1-1 · El tamaño persistente no conserva las identidades visibles ante inserciones.** El contrato sigue siendo «primeras `shown[list]` filas ∪ excepciones» (`candidate-plan.md:13`). Con 20 cobros y 16 expandidos, entra uno nuevo al principio: el anterior 16.º pasa a la posición 17 y queda oculto si no tiene una excepción, aunque siga cargado. Esto conserva el fallo grave de ocultar filas sin acción del cajero (`intent.md:23`). La prueba de cambiar el estado de otro cobro no cubre la inserción (`candidate-plan.md:19`). **Para cerrar:** conservar los IDs ya mostrados mientras sigan cargados, o ampliar el prefijo para incluirlos; definir qué ocurre con bajas y pérdida de una excepción `keep`. Exigir la prueba de inserción tras expandir, con identidades, foco y contador, además del cambio de estado ya previsto.

2. **P1-2 · La aceptación no llega al umbral que pretende verificar.** El bloque pasa a ocho, pero el fixture y la prueba conservan siete pagos por revisar y pretenden que expandir revele el sexto y séptimo (`candidate-plan.md:8`, `candidate-plan.md:18`, `candidate-plan.md:19`). Esas filas ya caben en el primer bloque; además, aplicar `keep` a todas las filas por revisar las deja visibles de entrada (`candidate-plan.md:13`). Una implementación que omita o abra mal el noveno pago todavía puede escapar a esa aceptación. **Para cerrar:** usar más de ocho pagos por revisar, con casos identificados de `checking` solo/combinado y las cuatro incidencias, y comprobar visibilidad y apertura del folio exacto más allá del primer bloque. Precisar si en la hoja todos son excepciones visibles o si se paginan: si son visibles desde el inicio, probarlo así; si se ocultan, probar su recuperación al expandir. Mantener los recorridos desde las tres pestañas, refresco y ausencia de escrituras ya añadidos.

3. **P2-2 · La solución física sigue sin cumplir el criterio sin scroll interno.** `max-height:85dvh` con desplazamiento propio hace accesibles las filas y «Cerrar», pero llamarlo vista modal no elimina que la lista de transacciones se recorra dentro de un contenedor desplazable (`candidate-plan.md:8`). El criterio vigente prohíbe scroll interno en esas listas (`intent.md:18`), y el arreglo original pedía una solución compatible. **Para cerrar:** ajustar la hoja a ese criterio o dejar documentada la aprobación de Diego para esta excepción. Las nuevas comprobaciones a 390 px y 200 % verifican la solución elegida; no autorizan por sí mismas el cambio de criterio.

## NO VERIFICADO

- Solo se verifica el cierre documental en el plan v2. No se evaluó una implementación nueva ni se ejecutaron `node --test && sh scripts/py-test.sh`, `connected-flow` o `visual-gate`; los escenarios citados son consecuencias del contrato escrito, no fallos observados en código nuevo.
- Foco real, Tab/Shift+Tab, lector de pantalla, geometría, zoom y conservación efectiva de productos/datos quedan pendientes de implementación y aceptación.
- No se midieron los tiempos ni se comprobó la disponibilidad de aprobación de Diego. No se accedió a producción, AWS ni pagos; tampoco se ejecutó el humo o la reversa. El cierre de P2-3 valida la planificación, no el cumplimiento del plazo ni el resultado operativo.
