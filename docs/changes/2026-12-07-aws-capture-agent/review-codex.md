# Revisión fase 1 · agente de captura en AWS

Implementó: claude · Revisó: codex (GPT-6 · high) · Fecha: 2026-12-07
Hash revisado: 998098d6e4b8ea622439280dba4c218361b7c678
esfuerzo: high · P0/P1/P2: 0/3/1

## Veredicto

Viable, condicionado a cerrar tres garantías antes de implementar el port.

## Bloqueantes

- P1 — **Plazo total.** Copiar `backend/pey.py:48` permite seguir leyendo un cuerpo lento después de vencer el bloqueo: otra Lambda podría llamar a IA mientras la primera continúa, incumpliendo `intent.md:15`. Reproduje localmente una lectura de 0.610 s con `urlopen(timeout=0.15)`: [el timeout limita operaciones bloqueantes](https://docs.python.org/3.13/library/urllib.request.html#urllib.request.urlopen). Exigir cancelación efectiva de conexión y lectura antes de vencer bloqueo y Lambda (28 s, `infra/stack.py:61`), descontando SSM/DynamoDB y reservando margen para responder. Probar lectura lenta y retraso previo, como exige el plazo de `src/agent.js:64`.

- P1 — **Aislar SSM del canal de pagos.** Añadir la key como lectura obligatoria en `_load()` haría que su ausencia, denegación o demora interrumpiera también WooCommerce y conciliación (`backend/router.py:268`, `backend/router.py:296`, `backend/router.py:300`). Precisar la carga opcional y acotada del agente: fallo → reglas con aviso, cero llamadas a IA y sin registrar secretos. Probar esos fallos manteniendo `/api/store`, consulta de pagos y barrido operativos (`intent.md:16`, `intent.md:22`).

- P1 — **Cota monetaria sin demostrar.** `intent.md:22` exige tope, pero no fija importes ni justifica que `maxCall` cubra el coste real: `src/agent.js:54` reserva esa cantidad y `src/agent.js:62` solo limita salida a 300 tokens. Coste superior a la reserva → gasto superior al presupuesto. Definir importes aprobados y una cota que cubra entrada, salida y tarifas; rechazar configuraciones insuficientes y conservar reservas ante consumo incierto. [OpenRouter admite restricciones de precio](https://openrouter.ai/docs/guides/routing/provider-selection#max-price). Probar esa cota.

## Debería

- P2 — **Capacidad compartida.** Hay 10 RCU/10 WCU (`infra/stack.py:46`); el ensayo concurrente omite al agente (`backend/tests/test_capacity.py:158`). Añadir sus intentos de bloqueo y reservas al escenario de caja/pagador/WooCommerce; cualquier aumento requiere decisión de Diego. Reutilizar `backend/core.py:411` y `backend/core.py:429`: ya ofrecen propietario, vencimiento y reserva idempotente.

## NO VERIFICADO

Sin ejecutar suites completas, DynamoDB Local ni llamadas reales; IAM, parámetros, costes y stage sin verificar. Sin acceder a AWS, producción, `.env*`, planes ni otros informes. Revisión del intent: condiciones del port, todavía sin implementación revisada.

Leí `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md` y las secciones de revisión cruzada y modelo/esfuerzo del flujo global. Hash de la entrada comprobado y coincidente.
