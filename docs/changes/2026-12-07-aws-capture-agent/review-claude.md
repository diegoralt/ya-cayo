Implementó: claude · Revisó: claude (informe del implementador, sin leer el de Codex)
Fecha: 2026-12-07
Hash revisado: 998098d6e4b8ea622439280dba4c218361b7c678
esfuerzo: high · P0/P1/P2: 0/2/4

## Veredicto
Viable: el candado, el presupuesto y la forma de la respuesta ya existen en `backend/`; el riesgo está en el plazo y en los logs.

## Bloqueantes
- P1: el `timeout` de `urllib` es por operación de socket (`backend/pey.py:62`), no total como `AbortSignal.timeout` (`src/agent.js:66`). Una respuesta a cuentagotas pasa del candado de 25 s y de los 28 s de la Lambda (`infra/stack.py:61`) → plazo total propio (hilo con `join` o lectura con plazo) y prueba.
- P1: una key mal pegada (con salto de línea) hace que `http.client` lance `ValueError` con la cabecera completa, y el router registra el mensaje de la excepción (`backend/router.py`, `handle`) → `strip()` al leerla, capturar todo alrededor de la llamada sin registrar el mensaje, y prueba con valor centinela.

## Debería
- P2: validación en paridad con `validateAi`: en Python `True` es `int`, `1.0` no lo es y `json` acepta `NaN`; comparar contra el JS como en `backend/tests/test_catalog.py`.
- P2: el parámetro de SSM debe ser opcional y su fallo no puede tumbar caja, pagador ni barrido (patrón de `store-secret`).
- P2: un parámetro más suma un `Decrypt` por arranque en frío y escrituras por propuesta: actualizar la estimación de `infra/README.md` y la medición de capacidad.
- P2: Vercel y AWS con la misma key de OpenRouter tendrían dos presupuestos independientes: usar una key aparte para AWS, con su propio límite.

## NO VERIFICADO
- Latencia a OpenRouter desde `us-east-1` y arranque en frío con la quinta lectura de SSM.
