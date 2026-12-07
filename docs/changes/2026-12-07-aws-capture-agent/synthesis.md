# Síntesis fase 1

Manda `intent.md`. Antecedentes: `review-claude.md` y `review-codex.md`. Falta `plan.md` (aprobación de Diego). Fase 2: `candidate-plan.md`, `review-plan-claude.md`, `verification-p1-claude.md` (Codex sin cuota; pedido de Diego).

**Coinciden:** el port es viable y reutiliza `reserve`/`release`/`reserve_spend` de `backend/core.py`; el plazo de `urllib` no es total; la key de SSM debe ser opcional; hay que medir capacidad.

**Sin desacuerdos** con lo que pidió Diego. **Falta que decida:** importes de presupuesto en AWS (máximo por llamada y diario) y si usa una key de OpenRouter aparte (recomendado: sí, con su propio límite).

| Hueco | Paso del plan | Verificación |
|---|---|---|
| P1 plazo total (ambos) | `backend/agent.py` con plazo absoluto que corta conexión y lectura | prueba de respuesta lenta y de demora previa |
| P1 key en logs (Claude) | `strip()` y capturar sin registrar el mensaje | prueba con centinela y salto de línea |
| P1 SSM no puede tumbar pagos (Codex; P2 Claude) | carga opcional y acotada, solo para el agente | ausente/denegado/lento: reglas; `/api/store`, pagador y barrido siguen |
| P1 cota monetaria (Codex) | importes aprobados, `max_price` de OpenRouter (comprobar en su documentación) y rechazo de configuración insuficiente | prueba de configuración y del cuerpo enviado |
| P2 capacidad | añadir el agente a `test_capacity.py`; subir capacidad solo con Diego | `sh scripts/py-test.sh` |
| P2 paridad de validación | comparar contra `src/agent.js` como en `test_catalog.py` | `sh scripts/py-test.sh` |
| P2 costo | actualizar inventario de `infra/README.md` (un `Decrypt` más por arranque) | revisión del diff |

## Decidido el 2026-12-07 (ver el añadido de `intent.md`)
Topes 50 / 100000 µUSD. Key: la misma de Vercel (el P2 de Claude sobre key aparte queda descartado por Diego); el límite de gasto de la key en OpenRouter es la única cota dura.
