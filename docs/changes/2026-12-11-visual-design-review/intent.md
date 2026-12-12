# Intent · Revisión del diseño visual de toda la solución

Pedido de Diego (11-dic-2026), tras probar la versión liberada (H1–H6):

> «Estaba haciendo las pruebas pero sigo sin estar convencido de lo que tenemos en diseño para la página, solicita información al bot kings ia que nos ayude a detectar mejoras que podamos aplicar en toda la parte visual de la solución, realiza la revisión con eso con ayuda de Codex y solicita otra revisión a toda la solución con otro agente con Codex con un perfil de UX Designer que nos ayude a complementar la búsqueda de mejoras.»

## Alcance
- Solo **revisión y hallazgos**: sin cambios de código en esta fase. Las mejoras que Diego apruebe entran después, por hitos y PR.
- «Toda la parte visual»: caja (`public/cashier.html`), pantalla del pagador (`public/pay.html`), tienda/plugin WooCommerce si tiene UI, estados vacíos y de error, microcopy, marca.
- Plazo de la entrega: 15-dic-2026 23:59. Cada hallazgo debe decir qué cabe antes de esa fecha.

## Insumos
1. Respuesta del bot «kings ia» (referentes, señales de confianza, reglas de marca). Se guarda **fuera del repo** (es público y trae reglas de marca de otro negocio de Diego); solo se resumen aquí las ideas que se adopten, en `synthesis.md`.
2. Revisión visual informada por ese insumo, con Codex: `review-visual-codex.md`.
3. Revisión a ciegas con perfil de diseñador UX, con Codex: `review-ux-designer-codex.md`.
4. Síntesis priorizada: `synthesis.md` (Claude).

## Límites que no se tocan
Convenciones del proyecto (`CLAUDE.md`): el servidor decide el pago; «pagado» solo con confirmación del servidor; sin sugerir oficialidad de pey ni Banxico; evitar «CoDi»/«pey» como marca; rotular lo simulado.

## Segunda cita (12-dic-2026, chat): aplicar la revisión
> «1. Aplica los 4 hitos 2. Si, si es necesario 3. No, a menos que sean necesarias para después 4. Si, si lo requerimos para tener el análisis más complejo, captura lo que falta. Toda implementación la debes ejecutar con Qwen»

Decisiones de Diego: se aplican los 4 hitos de `synthesis.md`; se puede tocar el backend si hace falta; `capturas/` no se sube al repo; se capturan los estados que falten solo si hacen falta para el análisis; toda implementación la ejecuta Qwen (ollama local, `tmax-9b`, familia qwen35) y Claude revisa, verifica y aplica.
Modelo de amenaza de la implementación: repo propio de uso interno; P1 = que una pantalla diga «pagado» o invite a pagar de nuevo sin confirmación del servidor, que se pierda dinero registrado o que se filtren datos de transacciones al pagador.
