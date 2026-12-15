# Plan: revisión profunda de UX, usabilidad y diseño visual de toda la solución

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-14 por Diego (plan mode); ajustado tras el P1 y los dos P2 de `review-plan-codex.md` (cierre verificado en `verification-p1-codex.md` (P1-01 y P2-01 cerrados; P2-02 cerrado con el requisito de teclado agregado))
- **Revisado por:** Codex · `review-plan-codex.md` · hash revisado `a276ea73ca4b2fbc08c869ac94c04c79a67046cc`
- **Presupuesto:** Codex ≤ 25 % semanal · Claude ≤ 6 M de peso, contados desde el intent (confirmado por Diego el 2026-12-14)

Carpeta: `docs/changes/2026-12-14-full-ux-redesign/` (intent corregido tras la fase 1; `synthesis.md` lista los acuerdos).

## Context
Diego pidió mejorar «toda la solución» (colores, componentes, textos, usabilidad), sin tope de tiempo, con rediseño completo permitido y despliegue por tandas pequeñas antes de la entrega (15-dic 23:59). Las reglas de pago del servidor no cambian. El diagnóstico de la revisión del 11-dic dice que marca, tipografía y contrastes de texto están bien y que los problemas son de **certeza operativa**; este plan parte de esa evidencia (backlog «B» de `docs/changes/2026-12-11-visual-design-review/synthesis.md`, defectos abiertos de H5) y la contrasta con auditorías nuevas, en vez de rediseñar a ciegas. Producción hoy: `1c17887`.

## Enfoque
Evidencia primero, dirección visual después, luego tandas pequeñas y reversibles. Cada tanda tiene su PR, revisión previa de Codex, revisión de Codex en GitHub, aprobación de Diego para el merge, `cdk diff`/`cdk deploy` con su aprobación, humo, evidencia en emulador y prueba manual de Diego antes de la siguiente.

Archivos que se tocan (patrón repetido): `public/cashier.html` (caja y acceso), `public/pay.html` (pagador), `public/voice.js` solo si cambia texto hablado; pruebas en `test/` (`cashier.test.js`, `pay.test.js`, nuevas `design-tokens.test.js`, `money-copy.test.js`); `test-support/visual-fixture.mjs` (servidor ficticio promovido desde la corrida de H5). `public/mockup.html` no se sirve en producción: fuera. No se toca `backend/`, `infra/` ni el contrato de la API.

Reutilizar: tokens `:root` y componentes base ya duplicados en ambas páginas (`--ac`, `--ok`, `.estado`, `.e-*`, `.marca`, botón base); `test-support/cashier-page.mjs` (DOM simulado); emulador Android + CDP de H5 (390 px).

Límite de arquitectura: las páginas son de un solo archivo con CSS en línea y la Lambda sirve solo tres recursos. Compartir un CSS exigiría una ruta nueva (cambio de backend): **no se hace**; los tokens se mantienen duplicados y `design-tokens.test.js` falla si divergen.

## Hitos
- [x] **H0 · Línea base e inventario inicial.** Etiqueta `baseline-1c17887` (versión recuperable; se confirma que coincide con lo desplegado) e `inventario.md` con la lista de pantallas y estados (caja: Cobrar, «En espera», Reportes con y sin datos, Productos con captura asistida y edición, registros manuales; pagador: pendiente, pagado, vencido, tardío, duplicado, importe distinto, enlace inválido; acceso y sesión vencida). · valida: `git rev-parse baseline-1c17887 && test -s docs/changes/2026-12-14-full-ux-redesign/inventario.md`
- [x] **H0b · Fixture y capturas «antes».** `test-support/visual-fixture.mjs` (API ficticia con el contrato real; escenarios por parámetro: lista, importes y nombres largos, POST lento/perdido, reporte, y los estados del pagador; arranque `node test-support/visual-fixture.mjs --port 8099 --scenario <n>` y cierre limpio) con su prueba `test/visual-fixture.test.js` que ejercita respuestas y transiciones (no solo importa el helper). Capturas «antes» a 360/390/430 px de cada pantalla y estado del inventario, locales en `capturas/` (no se suben; manifiesto con SHA). · valida: `node --test test/visual-fixture.test.js`
- [x] **H1 · Auditoría.** `auditoria.md`: salida de `web-design-guidelines`, `ui-mechanical-check` y `emil-design-eng` sobre las dos páginas, más el backlog B de la revisión del 11-dic y los defectos abiertos de H5, **más las observaciones de Diego de sus pruebas manuales** (le pido la lista aquí). Cada hallazgo: ID, severidad, evidencia (captura), propuesta, tanda. · valida: `test -s docs/changes/2026-12-14-full-ux-redesign/auditoria.md`
- [ ] **H2 · Dirección visual y contrato de textos.** `direccion-visual.md`: paleta, tipografía, espaciado, componentes (botón, tarjeta de cobro, estados, avisos, formulario, bandeja) y tono del texto, con **dos alternativas** de la pantalla Cobrar y del pagador vistas en el emulador para que Diego elija (la evidencia previa sugiere evolucionar la identidad, no reemplazarla). Umbrales del intent comprobados por `test-support/visual-check.mjs` (ver «Matriz por tanda»). `test/money-copy.test.js`: contrasta los valores **visibles** de titular y monto cobrado con la respuesta del servidor y falla si desaparecen «una captura de pantalla no cuenta como pago», «no pidas otro pago», estados pagado/pendiente/vencido, titular, monto cobrado, rótulos de simulación y «total ilustrativo». `test/design-tokens.test.js`: contraste ≥ 4.5:1 texto y ≥ 3:1 controles/estados, y tokens idénticos en caja y pagador. · valida: `node --test test/design-tokens.test.js test/money-copy.test.js`
- [ ] **T1 · Base común (tokens y componentes).** Aplica la dirección elegida a tokens, botón, tarjeta, estados, foco y formularios en ambas páginas, sin mover pantallas. · valida: `sh ~/.claude/bin/verify`
- [ ] **T2 · Caja: Cobrar, «En espera» y confirmaciones.** Layout y jerarquía, nombres largos, aviso de recuperación junto al cobro, barra fija, importes. Estados de dinero intactos; pruebas de los estados vencido, tardío, duplicado, importe distinto, fallo de consulta, creación incierta y respuestas fuera de orden. · valida: `sh ~/.claude/bin/verify`
- [ ] **T3 · Caja: Reportes y Productos.** Reporte con vacíos y errores, captura asistida, edición, carga y errores. · valida: `sh ~/.claude/bin/verify`
- [ ] **T4 · Pagador.** Textos de pagador remoto (no de mostrador), estados pagado/vencido/duplicado/importe distinto, QR, sello. · valida: `sh ~/.claude/bin/verify`
- [ ] **T5 · Acceso y textos.** Pantalla de acceso, sesión vencida, pasada de microcopy en toda la app, y revisión de accesibilidad (foco, teclado, texto ampliado al 200 %). · valida: `sh ~/.claude/bin/verify`
- [ ] **H6 · Cierre.** `aceptacion.md` con matriz esperado/observado por ID y estado, manifiesto de capturas, cada hallazgo corregido con evidencia o aplazado con motivo, riesgo residual y aceptación de Diego; `STATE.md` y documentos de entrega alineados con la versión elegida. · valida: `test -s docs/changes/2026-12-14-full-ux-redesign/aceptacion.md`

## Matriz por tanda (obligatoria; bloquea el avance)
Cada tanda lleva `matriz-<tanda>.md` vinculada al SHA revisado y al desplegado, con pasos del fixture, entrada, esperado/observado y evidencia antes/evento/después:
1. **Recorrido básico, siempre, en caja y pagador:** creación → monto y titular (el monto cobrado frente al total ilustrativo; el titular viene del servidor) → QR → confirmación → entrega única. Se verifica que repetir la acción no crea ni entrega una segunda vez y que, tras una incidencia, el pagador no conserva una invitación a pagar.
2. **Estados según afectación,** con cada exclusión justificada: vencido, tardío, duplicado, importe distinto, fallo de consulta, creación incierta recuperada, respuestas fuera de orden.
3. **Render (`test-support/visual-check.mjs`, por CDP en el emulador, antes de desplegar):** a 360/390/430 px y con texto al 200 %, mide objetivos táctiles ≥ 44 px, contraste calculado de cada pareja texto/fondo renderizada (≥ 4.5:1; ≥ 3:1 en controles y estados), foco visible, **operación con teclado** (Tab alcanza cada acción y Enter/Espacio la activan, en las superficies modificadas; T5 repite la pasada completa), desbordes y recortes de montos, avisos y acciones críticas; los estados no dependen solo del color. Cada fallo se liga a su ID.
4. **Un resultado financiero fallido bloquea la tanda y activa la reversa.** Evidencia local sobre el candidato antes de autorizar producción; tras el despliegue se acredita qué parte se comprobó sobre producción (humo y estados no destructivos) y qué solo en el fixture. No se exigen pagos bancarios reales por escenario simulado. La prueba manual de Diego se conserva.
5. **El `cdk diff` de cada despliegue debe mostrar solo código de la Lambda** (sin cambios de infraestructura ni de recursos con estado); si muestra otra cosa, se detiene y se consulta a Diego.

## Compuerta y reversa por tanda
Rama → pruebas → revisión previa de Codex (tope 3 rondas) → PR en español → revisión de Codex → **aprobación de Diego para merge** → `cdk diff` → **aprobación de Diego para `cdk deploy`** → `sh scripts/py-test.sh --smoke https://pey.drkingsia.com` → capturas en emulador de los estados de dinero de la tanda → **prueba manual de Diego en su celular** → siguiente tanda. El humo solo comprueba rutas; no cuenta como prueba del flujo de dinero.
- **Versión recuperable:** al cierre de cada tanda se anota aquí su SHA; la reversa es redesplegar el SHA anterior (`cdk deploy` con aprobación). Hoy: `1c17887`.
- **Disparadores de reversa:** un estado de dinero mal mostrado, «no pidas otro pago» ausente, acceso roto, humo en rojo o un defecto de cobro que Diego encuentre. La comprobación posterior repite humo y los estados de dinero; los cobros ya emitidos se conservan (la reversa solo cambia el código de la Lambda).
- **Congelación (confirmada por Diego, 2026-12-14):** sin despliegues después del 15-dic 18:00, con el último despliegue verificado antes de las 16:00, y demo, video e instrucciones grabados sobre esa versión.

## Verificación
`verification:` del repo (`node --test && sh scripts/py-test.sh`, vía `sh ~/.claude/bin/verify`) por tanda; pruebas nuevas por cada texto o estado tocado; evidencia en emulador Android a 390 px con el fixture (no sustituye al celular de Diego); `sh scripts/secrets-sweep.sh` antes de cada push; sin credenciales ni datos reales en capturas. NO VERIFICADO por naturaleza: Cognito real, voz con micrófono, lectores de pantalla, pago real, tema WooCommerce.

## Presupuesto
Confirmado por Diego (2026-12-14): Codex ≤ 25 % semanal · Claude ≤ 6 M de peso, contados desde el intent; se mide al cierre de cada fase con `model-usage.sh`.

## Riesgos y decisiones abiertas
- **Paleta (decidido 2026-12-14):** referencia de negocio neutra/genérica; alternativas sobrias (azul pizarra, verde profundo) que sirvan a cualquier comercio.
- Desplegar antes de la entrega puede dañar la versión del jurado: acotado por tandas, reversa y congelación; la decisión es de Diego.
- Dos alternativas visuales (H2) las elige Diego; la auditoría usa también sus observaciones manuales (H1).
- Las skills de auditoría se prueban en H1 sobre HTML de un solo archivo; si dan poco, el informe se apoya más en capturas y en el backlog existente.
- Backend: no se toca; los flags públicos de «pago por revisar» ya existen (H1a) y el rediseño solo los presenta.
- `STATE.md` describe intención (siguiente acción, decisiones abiertas) y no copia SHA ni hechos de despliegue.
