# Verificación del cierre · fase 2

Revisor: Codex (GPT-6) · esfuerzo high  
Fecha: 2026-12-01 (CDMX)  
Hash revisado: e862e6664d8853c0a469a37647323147321dc587  
esfuerzo: high · P0/P1/P2: 0/0/1

El hash calculado con `git hash-object candidate-plan.md` coincide. Revisión limitada a los cinco hallazgos de `review-plan-codex.md` y a las correcciones correspondientes. Las referencias a `candidate-plan.md` corresponden a esta carpeta. Se mantienen las reglas y fuentes leídas en la revisión inicial (`AGENTS.md`, `CLAUDE.md`, `REVIEW.md` y `docs/agentes.md`). El cierre es documental, sobre el plan: implementación, pruebas SQL y ejecución en producción **NO VERIFICADAS** en esta comprobación.

## Veredicto

CIERRE PARCIAL: ambos P1 y dos P2 cerrados; permanece abierto el P2 de captura parcial en la entrega H1+H2, sin hallazgos nuevos.

## Estado por hallazgo

- **CERRADO — P1: línea de corte sin UI que envíe líneas.** H1 incluye ahora catálogo y modo desde el servidor, ticket editable por cantidades, envío de `{ lines, method, attempt }`, retirada del cálculo local y separación del cobro manual; además exige comprobar en navegador que añadir `amount: 999` no altera el monto del QR (`candidate-plan.md:46`). H2 conecta la captura al endpoint del servidor (`candidate-plan.md:47`). La línea de corte exige esa caja conectada y contempla retirar la IA también si falla la compatibilidad real de H5 (`candidate-plan.md:44`). Esto resuelve el escenario del P1 original: el ticket del catálogo ya no entra como cobro manual por carecer de líneas.

- **CERRADO — P1: variables configuradas después de construir el deploy.** La secuencia corregida exige configurar Production antes del merge y construir otro deployment si después cambia alguna variable. Antes de crear un QR, exige verificar `chargeMode: 'test'` y, cuando corresponda, `source: 'ai'` en la URL exacta; el cobro de $0.01 y la promoción se hacen sobre ese mismo deployment (`candidate-plan.md:53`). El modo por defecto también pasa a `test` (`candidate-plan.md:16`).

- **CERRADO — P2: plazo del candado.** El vencimiento adquirido fija ahora un plazo absoluto para las operaciones posteriores, incluida la reserva de gasto. Antes de llamar al proveedor se resta el tiempo consumido y un margen de 3 s; con menos de 5 s disponibles se usan reglas, y en otro caso el timeout es el menor entre 15 s y el tiempo restante. La liberación queda en `finally`, condicionada al vencimiento exacto de la adquisición (`candidate-plan.md:25`). H3 exige comprobar demoras de BD, ausencia de llamadas solapadas y liberación de la reserva propia (`candidate-plan.md:48`). Queda resuelto en el diseño el escenario original de una espera que prolongaba el `fetch` más allá del candado.

- **CERRADO — P2: ventana del presupuesto.** Se declara explícitamente una ventana fija de 24 h desde la primera reserva, se reconoce la posibilidad de dos topes alrededor del reinicio y se establece cómo ajustar el presupuesto tolerable. Se conserva la admisión atómica y no se devuelven reservas tras errores (`candidate-plan.md:26`). H3 incorpora los casos de primer INSERT, reserva superior al tope, igualdad, rechazo, concurrencia y vencimiento exacto (`candidate-plan.md:48`). Se adopta así la alternativa de ventana fija propuesta en el informe, sin prometer una ventana móvil.

- P2 — **ABIERTO: captura parcial por reglas sin bloqueo en el corte H1+H2.** La detección del ejemplo original sí se corrige: «un café y una pizza» produce café más `incomplete: true`, sin key y tras fallo del proveedor (`candidate-plan.md:21`, `candidate-plan.md:47`, `candidate-plan.md:48`). Sin embargo, el bloqueo de «Cobrar» y la presentación de dudas siguen asignados a H4 (`candidate-plan.md:49`), mientras la entrega de corte continúa siendo únicamente H1+H2 (`candidate-plan.md:44`). Aunque la sección general de UI prescribe el bloqueo (`candidate-plan.md:34`), H1/H2 no lo incluyen como condición de entrega. Por tanto, el corte todavía permite implementar una caja que reciba la captura parcial y cobre solo el café sin exigir corregirla: falta la parte de corrección humana antes de cobrar del hallazgo original. **Arreglo:** trasladar a H2 el aviso visible y el bloqueo por `incomplete`, con una comprobación del flujo sin key: la frase devuelve la duda, «Cobrar» permanece deshabilitado y solo se habilita tras corregir y confirmar el ticket. Mantener en H3 el mismo caso tras fallo del proveedor. H4 puede conservar el trabajo de UI restante.
