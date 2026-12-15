# Síntesis · fase 1

## Índice
- `intent.md` manda. `review-codex.md` y `review-claude.md` son antecedentes (0 P0/P1; 3 P2 de Codex, coinciden con los míos en tipografía y correos).
- Antecedentes del diseño: `../2026-12-14-full-ux-redesign/` (aceptacion.md, matriz-T5/T6) y memoria `project-direccion-visual-b-fintech`.

## Coincidencias
- Login: solo lo que admite managed login (colores, logo, fondo, botón); Manrope no es configurable allí. Correos: HTML con estilos en línea y pila de sistema.

## Decisiones (propuestas; Diego las confirma al aprobar el plan)
1. **Manrope en caja/pagador:** exige `font-src` en la CSP y servir la fuente, es decir tocar `backend/router.py`, que está excluido (CLAUDE.md «no tocar backend/»). **Por defecto: sin cambio de backend; Manrope declarada con pila de respaldo (`ui-rounded`/system-ui)** y B se logra con índigo, tarjeta héroe, tiles e iconos. Si Diego quiere Manrope real, es un mini-cambio de CSP aparte con su aprobación.
2. **Marcadores:** invitación lleva `{username}` y `{####}`; código/recuperación solo `{####}`.
3. **Evidencia:** `visual-check` y `connected-flow` salen 0 aunque haya hallazgos → se leen sus resultados (móvil, escritorio, zoom 200 %); importes/estados del recorrido se comparan a mano. Invitación y recuperación reales: solo con Diego en su correo; si no, NO VERIFICADO.

## Mapa hueco → paso → verificación
| Hueco | Paso del plan | Verificación |
|---|---|---|
| Manrope/CSP | Hito caja usa pila de respaldo | grep de CSP sin cambios en `backend/` (git diff vacío) |
| Marcadores por correo | Hito Cognito/correos | `infra/tests/test_stack.py` exige marcadores exactos por tipo |
| Login/correos sin evidencia | Hito Cognito/correos | `cdk diff` revisado por Diego + envío real a su correo, o NO VERIFICADO |
| Regresión visual | Hitos caja y pagador | visual-check + connected-flow leídos, `verification:` en verde |
| Pendientes H6 | Hito final | solo corrección de docs en el mismo PR; sin tocar lógica |
