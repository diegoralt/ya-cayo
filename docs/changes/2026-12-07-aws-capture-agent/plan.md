# Plan: agente de captura con IA en AWS

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-07 por Diego
- **Revisado por:** Claude en sesión nueva (Codex sin cuota; pedido de Diego) · `review-plan-claude.md` (hash 0ade709) y `verification-p1-claude.md` (hash f91b03b)
- **Presupuesto:** Codex ≤ 8% semanal · Claude ≤ 20M de peso, contados desde el intent

## Cambios
1. **`backend/agent.py` (nuevo)**, port de `src/agent.js` (mismo prompt, modelo, avisos y forma de respuesta; Vercel no se toca):
   - Orden: configuración → cota de costo → candado `reserve("agent:lock", 25)` → `reserve_spend("agent:spend", maxCall, diario, 24 h)` → llamada única → validar → `release`. La reserva de gasto nunca se devuelve.
   - **Cota de costo:** `provider = {max_price: {prompt: 0.03, completion: 0.03}, require_parameters: true}` (USD por millón = µUSD por token). Antes de candado y gasto: `(suma de bytes UTF-8 de cada `content` + 64 + 300) × 0.03 ≤ maxCall` (supone ≤ 1 token por byte); si no cabe, no se llama ni se reserva, con aviso «por reglas, sin IA: texto demasiado largo para el tope por llamada». Con 50 µUSD, 300 «é» cabe (47.7, margen de ~76 bytes: una prueba falla si deja de caber al tocar el prompt); 300 «€», CJK o caracteres de control no.
   - **Proveedores que pasan el filtro** (lista pública de endpoints, consultada 2026-12-07; USD por millón entrada/salida, los cuatro admiten `response_format`, `max_tokens` y `temperature`): DeepInfra fp8 0.029/0.03, DeepInfra flex 0.0232/0.024, NextBit 0.03/0.03, Parasail 0.03/0.03. Io Net queda fuera (sin `response_format`). Si suben precios, no hay proveedor y responden las reglas: por eso se registra el código HTTP o el tipo de excepción, nunca mensaje ni cuerpo.
   - Cuerpo en UTF-8 como `JSON.stringify`: `ensure_ascii=False`, separadores compactos y `.encode('utf-8', 'backslashreplace')` (un sustituto suelto sale como `\udxxx`). Cabecera `User-Agent` genérica.
   - **Plazo total:** `min(15 s, fin del candado − 3 s, tiempo restante de la Lambda − 3 s)`; menos de 5 s → reglas. La llamada entera (`http.client.HTTPSConnection`, sin redirecciones) corre en un hilo daemon y se espera con `join(plazo)`: cubre DNS, conexión, TLS, cabeceras y cuerpo. Al vencer: marca «vencido», `shutdown()` del socket guardado tras `connect()` (no `conn.sock`, que `http.client` pone a `None`) y reglas. El hilo comprueba la marca después de conectar: nunca envía la petición pasado el plazo. Respuesta limitada a 64 KB.
   - **Key y logs:** `strip()`; todo lo que rodea la llamada se captura sin registrar el mensaje de la excepción.
   - `validate_ai` en paridad con `validateAi`: rechaza `NaN`/`Infinity`; guarda contra entero gigante antes de `catalog._qty`; `id` no cadena no revienta; recorte y `trim` de dudas como en JS (unidades UTF-16 con `surrogatepass`, BOM). Todo error al validar cae a reglas. Se corrige `text_too_long`, que hoy da 502 con un sustituto suelto.
2. **`backend/core.py`:** `reserve_spend` guarda `rids` solo si el llamante pasa `rid`. Hoy acumula un UUID por reserva: con 2000 llamadas el ítem pasa de 70 KB y cada escritura costaría ~70 WCU de 10 aprovisionadas. El agente no pasa `rid`: una respuesta perdida de DynamoDB solo puede contar gasto de más. Sin otros llamantes de producción.
3. **`backend/router.py`:** `/api/agent` y `/api/catalog` usan el agente. La key se carga solo en esas dos rutas (nunca en webhook, tienda, pagador ni barrido), con cliente SSM propio (conexión y lectura 2 s, un intento). Éxito: se guarda 5 min; fallo o ausencia: 60 s, y responden las reglas. `/api/catalog` informa `ai: true` si la configuración está completa y SSM no respondió `ParameterNotFound` (un fallo pasajero nunca oculta el aviso de que OpenRouter recibe el texto).
4. **`infra/stack.py`:** variables no secretas `AGENT_MODEL=mistralai/mistral-nemo`, `AGENT_DAILY_BUDGET_MICROUSD=100000`, `AGENT_MAX_CALL_MICROUSD=50`. IAM ya cubre `/yacayo/*`. Capacidad sin cambios.
5. **Docs:** `infra/README.md` (parámetro `openrouter-api-key`, un `Decrypt` más, costo de IA, límite en la key), docstrings «no AI on AWS». Los textos de entrega (README raíz, `docs/entrega/`) cambian solo tras la comprobación real.

## Pruebas (`backend/tests/test_agent.py`, DynamoDB Local y servidor local en lugar de OpenRouter)
- Paridad con node: `validateAi` y el cuerpo enviado, con sustitutos sueltos y emoji partido.
- Cota: cabe / no cabe; en el segundo caso no hay llamada ni reserva.
- Candado ocupado, presupuesto agotado, sin tiempo, HTTP de error, `error` en 200, respuesta cortada: reglas con su aviso.
- Plazo: cuentagotas con `Connection: close` y con keep-alive, y demora en el handshake: vuelve a tiempo y no envía tras vencer.
- Key centinela con salto de línea: no aparece en logs ni respuesta.
- SSM ausente, denegado o lento: reglas (y `ai` del catálogo según el caso); `/api/store`, pagador y barrido ni lo leen. La key caduca a los 5 min.
- Sin PIN: cero llamadas.
- `reserve_spend` sin `rid` no crece.
- `test_capacity.py`: costo de `POST /api/agent` (una captura cada 10 s) sumado al escenario concurrente.
- `infra/tests/test_stack.py`: las tres variables y ninguna key en el entorno.

## Compuerta (cada paso con aprobación de Diego)
1. Diego fija el límite de gasto de la key en OpenRouter y crea `/yacayo/openrouter-api-key` (SecureString).
2. `cdk diff` y `cdk deploy`.
3. Recargar la caja, `sh scripts/py-test.sh --smoke <url>` y hasta 10 llamadas reales (≤ US$0.0005 reservados), con el PIN puesto por Diego. Comprobar `source: 'ai'`, rótulo y latencia.
- Revertir: borrar el parámetro (reglas en ≤ 5 min) o desplegar el commit anterior. Corte inmediato: desactivar la key en OpenRouter (afecta también a Vercel).

## Decidido
El PR #32 se cierra sin mergear (2026-12-07); sus textos se rehacen sobre AWS en H5.

## Hitos
- [x] H1 agente y `reserve_spend` probados en local · valida: `sh scripts/py-test.sh`
- [x] H2 rutas, stack, capacidad y docs · valida: `node --test && sh scripts/py-test.sh`
- [x] H3 revisión previa del diff, PR · valida: `sh scripts/secrets-sweep.sh` y revisión sin P0/P1
- [x] H4 desplegado y comprobado en el stage (manual: respuesta `source: 'ai'` en la caja)
- [x] H5 textos de entrega actualizados · valida: `node --test && sh scripts/py-test.sh`

- 2026-12-07: el 2.º corte pasa al 15-dic (anuncio del organizador); no cambia el alcance.
- 2026-12-07, H4: respuesta con rótulo de IA en el stage («un capuchino y tres conchas» → 1 Capuchino, 3 Pan dulce); 7 llamadas, sin errores en los logs revisados tras las primeras 6. Diego reportó antes un fallo con «concha»/«pizza» que no quedó capturado; «concha» salió bien al repetir. Proveedor por llamada no comprobado en OpenRouter.
