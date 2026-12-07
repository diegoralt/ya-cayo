Implementó: claude · Revisó: claude (sesión nueva, en el papel de Codex por pedido de Diego)
Modelo: claude-sonnet-5-5 · Fecha: 2026-12-07
Hash revisado: 0ade709683ea8863ef3ad46bafc99e0b83970daf
esfuerzo: high · P0/P1/P2: 0/2/4

## Veredicto
No aprobar todavía: el plazo total, tal como está descrito, no corta en dos casos que reproduje, y nada demuestra que quede algún proveedor bajo el `max_price` propuesto.

## Bloqueantes

- P1 — **El plazo total no es total** (`candidate-plan.md:8`).
  - **Prueba:** servidor TLS local, plazo de 1 s y `threading.Timer` que llama a `conn.sock.shutdown()`.
    - Respuesta con `Connection: close` a cuentagotas: `getresponse()` deja `conn.sock = None`, el temporizador muere con `AttributeError` y la lectura dura los 3.0 s completos.
    - Temporizador que vence durante el handshake TLS: `OSError: Bad file descriptor`. Como dispara una sola vez, después no queda plazo, y la llamada duró 4.5 s.
  - **Además, por lectura de la biblioteca (no probado):** durante la conexión TCP `conn.sock` aún es `None`, y el `timeout` se aplica a cada dirección que devuelva el DNS. El residual no es solo la resolución DNS.
  - **Escenario:** un goteo, con el `timeout` por lectura renovándose, llega a los 28 s de la Lambda (`infra/stack.py:61`). La caja recibe un error en lugar de las reglas, y el gasto ya quedó reservado.
  - **Arreglo:** hacer la llamada completa en un hilo daemon y esperar con `join(plazo)`; si vence, responder por reglas y cerrar el socket como limpieza. Esto cubre también DNS y conexión.
  - **Alternativa:** `conn.connect()` explícito, guardar `sk = conn.sock`, recalcular el tiempo restante y que el temporizador actúe sobre `sk`. En mi prueba cortó a 1.0 s con `Connection: close`, pero no cubre la fase de conexión.
  - **Pruebas a exigir:** `Connection: close` a cuentagotas y demora antes de terminar el handshake. Un goteo con keep-alive sí se corta con el diseño actual, así que esa prueba sola pasaría en verde.

- P1 — **`max_price` 0.03/0.03 con `require_parameters` puede dejar el modelo sin proveedor** (`candidate-plan.md:6`).
  - **Falta la comprobación:** `synthesis.md` pedía verificar esto en la documentación, y el plan no registra precios ni proveedores.
  - **La corrida real no lo cubre:** se hizo sin objeto `provider` (`src/agent.js:62-63`). Responder con NextBit y DeepInfra a unas 7 µUSD (`corrida-real.md`) no demuestra que cada precio, de entrada y de salida, sea ≤ 0.03.
  - **Riesgo concreto:** de memoria, sin verificar, DeepInfra ha cobrado 0.04 por la salida de este modelo.
  - **Escenario:** ningún proveedor cumple, y cada captura reserva 50 µUSD y responde «la IA no respondió». Se descubriría ya desplegado (H4), sin pista en los logs porque el plan no registra el motivo.
  - **Arreglo:** antes de H1, consultar la lista pública de endpoints del modelo (no requiere key) y anotar en el plan precios y parámetros admitidos de los proveedores que pasan el filtro.
  - **Si la salida necesita 0.04:** separar los dos precios en la fórmula. 300 «é» daría unas 50.7 µUSD y ya no cabría en 50, así que Diego tendría que decidir.
  - **Diagnóstico:** registrar el código HTTP y el tipo de excepción, nunca el mensaje ni el cuerpo.

## Debería

- P2 — **«Revertir» promete más de lo que hace** (`candidate-plan.md:32`).
  - **Escenario:** Diego borra el parámetro, pero la instancia conserva la key mientras viva, y el barrido cada 5 min (`infra/stack.py:81-85`) tiende a mantenerla viva. Un `cdk deploy` sin cambios no recicla nada, así que «inmediato si se redespliega» no se cumple.
  - **Arreglo:** dar caducidad a la key guardada (por ejemplo, 5 min), o definir el apagado como un cambio de configuración que sí se despliegue (vaciar `AGENT_MODEL`). El corte inmediato es desactivar la key en OpenRouter, que también afecta a Vercel por ser la misma.

- P2 — **El texto puede salir a OpenRouter con el aviso oculto** (`candidate-plan.md`, Cambios 3).
  - **Escenario:** la caja pide `/api/catalog` una sola vez (`public/cashier.html:237`, `:285-288`). Si en esa llamada SSM falla, recibe `ai: false`, oculta «OpenRouter recibe el texto…» y rotula «sin IA». Pasados 60 s, o en otra instancia, `/api/agent` ya tiene key y envía el texto.
  - **Arreglo:** si el fallo no es `ParameterNotFound` y la configuración está completa, el catálogo debe informar `ai: true`. En la compuerta, recargar la caja después de crear el parámetro.

- P2 — **La cota de costo está mal definida y tiene poco margen** (`candidate-plan.md:6`).
  - **Definición:** «bytes de los mensajes» admite dos lecturas. Con 300 «é», sumar los bytes de cada `content` da 47.7 µUSD (cabe); serializar `messages` da 51.2 (no cabe).
  - **Margen:** incluso con la primera lectura quedan unas 2.3 µUSD (unos 76 bytes). Al iterar el prompt, que es el objetivo siguiente, textos largos en español caerían a reglas sin que nadie lo note.
  - **Otros casos:** 300 caracteres «€» o CJK dan 56.7 y no caben. El plan tampoco dice qué aviso se muestra cuando no cabe, y `src/agent.js` no tiene uno para eso.
  - **Arreglo:** fijar que se suman los bytes de los `content`, definir el aviso y añadir una prueba que falle si 300 «é» deja de caber.

- P2 — **Los sustitutos UTF-16 sueltos rompen la paridad** (`candidate-plan.md:7`, `:10`).
  - **Diferencia:** `JSON.stringify` los escapa; `ensure_ascii=False` seguido de `.encode()` lanza `UnicodeEncodeError`.
  - **Escenario:** una duda del modelo con `\ud800`, o un recorte a 120 unidades que parta un emoji, lanza la excepción si no se usa `surrogatepass`. Sería un 502 después de gastar, en vez de la respuesta que da Vercel.
  - **Ya ocurre hoy:** `text_too_long` (`backend/catalog.py:129`) lanza la misma excepción con `{"text":"\ud800"}`.
  - **Arreglo:** usar `surrogatepass` en el recorte, dejar `validate_ai` dentro de un `try` que caiga a reglas y añadir ambos casos al corpus de paridad.
  - **Relacionado:** confirmé que `_qty(10**400)` lanza `OverflowError`. El plan ya lo prevé, pero la guarda tiene que ir antes de reutilizar `catalog._qty`.

## NO VERIFICADO
- **Precios, proveedores y parámetros en OpenRouter:** la conexión a `openrouter.ai` fue denegada en esta sesión y no la reintenté. Tampoco comprobé la sintaxis de `max_price` en su documentación.
- **Supuesto de ≤ 1 token por byte con 64 de plantilla:** no sé si algún proveedor añade instrucciones propias con `response_format`.
- **`http.client` sin `User-Agent`:** no sé si OpenRouter o su proxy lo rechazan; `fetch` de Node sí manda uno.
- **Suite y capacidad:** no corrí `node --test` ni `sh scripts/py-test.sh`, ni medí las WCU de `/api/agent`. El plan debería decir qué ritmo de capturas supone en `test_capacity.py`, porque a diferencia del sondeo no tiene uno fijo.
- **Versión de Python:** la prueba de plazo corrió en 3.15.2 local, no en el 3.13 de la Lambda. El script está en `/private/tmp/claude-501/-private-var-folders-h9--5zvnbmn2rn3v2x46vb2-5r80000gn-T-review-claude-9Grr5D/9fba8e78-b0b6-44ef-88d8-2ca96f1ba8ad/scratchpad/deadline.py`.
- **AWS desplegado, SSM, IAM en ejecución y límite de gasto de la key:** no los toqué. No leí `.env*` ni `review-claude.md`.
