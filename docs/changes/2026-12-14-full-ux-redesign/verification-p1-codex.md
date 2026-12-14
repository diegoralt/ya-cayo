# Verificación de cierre · fase 2

Revisor: Codex (GPT-6 · esfuerzo medium)
Fecha: 2026-12-14
Hash revisado: 44a5af25cd381c8eb3eb264b05b4bb946abeeefb
esfuerzo: medium · P0/P1/P2: 0/0/1

## Veredicto

**P1-01 y P2-01 cerrados en el plan; P2-02 parcialmente cerrado.** No quedan bloqueantes de la revisión anterior. Sigue pendiente hacer obligatoria la comprobación de operación con teclado antes de desplegar cada tanda afectada. No se identificaron P0/P1 introducidos por las correcciones.

El resultado de `git hash-object plan.md` coincide con el hash solicitado. Esta verificación se limita a los tres hallazgos de `review-plan-codex.md` y aplica las reglas ya leídas de `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` y las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`.

## Estado por hallazgo

**P1-01 · Cerrado.** La sección «Matriz por tanda» exige un artefacto vinculado al SHA revisado y desplegado, con entradas, pasos, esperado/observado y evidencia antes/evento/después (`plan.md:34`, `plan.md:35`). El recorrido básico es obligatorio siempre en caja y pagador; incluye monto/titular del servidor, QR, confirmación, entrega única, repetición sin segunda creación/entrega y retirada de la invitación a pagar tras una incidencia (`plan.md:36`). Los estados excepcionales tienen exclusiones justificadas (`plan.md:37`). La evidencia local debe preceder a la autorización de producción; se distingue de la comprobación posterior sobre producción y un fallo financiero bloquea la tanda y activa la reversa (`plan.md:39`). H0b incorpora el contrato real y los estados del pagador al fixture, y H2 contrasta los valores visibles con la respuesta del servidor (`plan.md:24`, `plan.md:26`). No falta una corrección del plan para cerrar este hallazgo; queda ejecutar y revisar esa evidencia durante la implementación.

**P2-01 · Cerrado.** Los hitos quedan ordenados como inventario inicial H0 → fixture y capturas H0b → auditoría H1 (`plan.md:23`, `plan.md:24`, `plan.md:25`). Se sustituye el comando inválido por `node --test test/visual-fixture.test.js`, con una prueba que debe ejercitar respuestas y transiciones. Se especifica el arranque del servidor con puerto y escenario, además del cierre limpio (`plan.md:24`). El comando ya identifica una prueba concreta prevista; su existencia y funcionamiento corresponden a H0b, no se dan aquí por ejecutados.

**P2-02 · Parcialmente cerrado.** La matriz obligatoria adelanta la validación de render a cada tanda antes del despliegue: identifica `test-support/visual-check.mjs`, ejecución mediante CDP, anchos 360/390/430 px, texto al 200 %, objetivos táctiles, contraste renderizado, foco visible, recortes y redundancia al color, con fallos vinculados a IDs (`plan.md:35`, `plan.md:38`). Esto cierra la brecha de revisar solo tokens o solo la línea base.

**Falta:** exigir también la **operación con teclado** en las superficies modificadas antes de desplegar cada tanda. La matriz solo menciona foco visible; la comprobación de teclado sigue asignada a T5 (`plan.md:38`, `plan.md:31`). Poder visualizar el foco no demuestra que Tab alcance las acciones y que Enter/Espacio las activen. Añadir ese recorrido y su resultado a la matriz por tanda, manteniendo la pasada final de T5, termina de cerrar el hallazgo sin ampliar su alcance.

## NO VERIFICADO

- No se ejecutaron pruebas ni scripts futuros: se verifica la corrección del plan, no su implementación. El fixture, sus transiciones y la comprobación de render siguen como compromisos de H0b/H2 (`plan.md:24`, `plan.md:26`).
- No se acreditan capturas, render, accesibilidad real, pruebas físicas de Diego ni el recorrido financiero ejecutado. La matriz define la evidencia que habrá que producir (`plan.md:35`).
- No se consultó ni modificó producción. No se verificaron el despliegue actual, la reversa ni la versión final de entrega; siguen sujetos a las compuertas y comprobaciones del plan (`plan.md:43`, `plan.md:44`, `plan.md:45`, `plan.md:46`).
