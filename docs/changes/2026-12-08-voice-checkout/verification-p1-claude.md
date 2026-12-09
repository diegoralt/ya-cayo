# Verificación P1 · §7.1 · ronda 2
Implementó: Codex · Revisó: Claude
Modelo: claude-opus-5-5 · Esfuerzo: high
Fecha: 2026-12-09
Hash revisado: ae6cd1340fd625c035d8b97cf3d79d7309a098c1
esfuerzo: high · P0/P1/P2: 0/1/2

## Veredicto
- **P1-2 queda cerrado.**
- **P1-1 queda cerrado en el escenario original.** Al pedir «dos cafés y un pastel» y repetir «dos cafés», ya no sobran los 2 cafés.
- **Pero el arreglo de P1-1 abre una contradicción nueva de dinero (P1-5).** Ahora hay líneas «reconocidas» en pantalla que no están en la cuenta. §7.1.1 no dice si esa propuesta deja la cuenta bloqueada, ni cómo se distinguen esas líneas de la cuenta. Así, un cajero honesto puede cobrar sin esas líneas.
- Hace falta un anexo de dos frases en §7.1.1, con su prueba.

## P1

**P1-1 · Sumar, no reemplazar: cerrado en su escenario**
- «Una propuesta con dudas no suma nada»: con «dos cafés y un pastel» y luego «dos cafés», la cuenta queda en café ×2.
- La repetición parte de la cuenta anterior.
- La voz pasa al método solo con `!blocked`, y si no dice «Hay dudas: revisa el ticket». Con esto cierra también el agravante de «Cobro cancelado».
- El tope de 20 que recorta cuenta como duda, así que tampoco suma. Es coherente.
- La prueba queda fijada en §7.1.6, dentro del bloque que corta `cashier.test.js`.

**P1-2 · «Quita…» se vuelve «agrega»: cerrado**
- Cómo queda cada frase:

  | Frase | Paso `next` | Primera pregunta, como pedido |
  |---|---|---|
  | «no quiere el pan» | tiene «no» y no es frase completa: no cambia nada | el servidor la marca por `no`, y con dudas no suma |
  | «no, quita el pan» | igual: no cambia nada | igual: no suma |
  | «ya no lo quiere» | igual: no cambia nada | igual: no suma |
  | «saca el café» | no es verbo del navegador ni lleva «no», va como pedido | el servidor la marca por `sac…`, y con dudas no suma |

- «sácale»/«quítale» con tilde también caen. El servidor ya pliega los acentos con `_fold` (`backend/catalog.py:115`), y las reglas trabajan sobre ese texto.
- Las precedencias del paso `next` van en el orden escrito. Así, «ya no quiere el pan» se resta antes de caer en «cualquier otra frase con no».
- Las pruebas pedidas en la ronda 1 están en §7.1.6: `voice.test.js` y `test_agent.py`.

**P1-5 (nuevo) · Las líneas reconocidas se ven en pantalla pero no se cobran**
- **Origen:** §7.1.1 dice que una propuesta con dudas «muestra las dudas y las líneas que reconoció, y la cuenta queda igual». Pero el bloqueo acumulado solo nombra «ediciones y cambios de catálogo» (`blocked = blocked || …`). No dice si esa propuesta bloquea, ni dónde se pintan esas líneas.
- **Hoy:** las dudas solo se pintan dentro de `if (blocked)`, junto a «Confirmar ticket» (`public/cashier.html:412-416`). Y `gate()` solo desactiva los botones de cobro con `blocked` (`:405`).
- **Lectura A (la propuesta no bloquea):**
  1. La cuenta abierta tiene pan ×1, limpia.
  2. El cajero escribe «dos cafés y un pastel».
  3. La pantalla muestra «no reconocí: un pastel» y «2 cafés».
  4. «Cobrar» sigue activo, cuando antes una propuesta con dudas siempre lo desactivaba (comentario de `:403`).
  5. El cajero entiende que solo falta el pastel y cobra. Se cobra solo el pan: $15 en vez de $75.
- **Lectura B (la propuesta bloquea):**
  - Los «2 cafés» quedan en la caja de dudas, junto a «Confirmar ticket».
  - Ese botón confirma la cuenta, que no los incluye.
  - El resultado es el mismo cobro de menos.
- **Mismo estándar de la ronda 1:** el total visible no basta cuando lo que la pantalla señala junto al botón no coincide con lo que se cobra.
- **Arreglo (anexar a §7.1.1, en el bloque que corta `cashier.test.js`):**
  - Una propuesta con dudas deja un estado `pending` (sus dudas y sus líneas), que desactiva cobrar, efectivo y transferencia igual que `blocked`.
  - Las líneas se pintan solo como texto: «No agregué nada: 2 cafés · no reconocí: un pastel». Nunca van en la lista de la cuenta ni junto a «Confirmar ticket».
  - `pending` se borra con la siguiente propuesta, con cualquier toque de producto, con «Vaciar» o con «Descartar».
  - Así, con «dos cafés y un pastel» y luego «dos cafés» limpio, la voz sigue al método.
  - `blocked` queda igual: es para ediciones y catálogo, y una propuesta limpia nunca lo desbloquea.
  - Opcional: «Agregar lo reconocido», como decisión explícita.
- **Prueba:** con una cuenta de pan ×1, «dos cafés y un pastel» debe cumplir tres cosas:
  - `qty` no cambia.
  - Los botones de cobro quedan desactivados.
  - La duda contiene «No agregué nada».

  Luego, con «dos cafés», queda pan ×1 y café ×2, y la voz pasa al método.

**P2 (no cuestan dinero)**
- **Bandera del servidor:**
  - §7.1.2 debe decir que la bandera se aplica sobre `_fold(text)` con límites de palabra: `\bno\b`, `\bsin\b`, `\bmenos\b`, `\bquit\w*`, `\bsac\w*`, `\belimin\w*`, `\bborr\w*`.
  - Si se toma como subcadena, «uno», «bueno» o «nopal» dejarían todo con dudas.
  - Un producto llamado «Pan sin gluten», «Borrego» o «Sacher» nunca se podrá dictar: siempre sale con dudas.
  - Es seguro, pero conviene anotarlo en `docs/` o excluir las palabras que coinciden dentro de un nombre del catálogo.
- **Respuesta del paso `next`:**
  - «no, en efectivo» y «efectivo no, transferencia» caen en «otra frase con no» y reciben «dilo como quita …». Es una respuesta que confunde.
  - Mejor: «No entendí: di el método, o "quita …"».

## NO VERIFICADO
- **Respuesta de la IA:** no hice ninguna llamada a `mistral-nemo`. Los cierres de P1-2 no dependen de ella: la bandera del servidor corre con IA y por reglas, y lo marcado ya no suma.
- **Pruebas:** no volví a correr `node --test` ni `sh scripts/py-test.sh`. El cambio solo toca `plan.md`, y en la ronda 1 había 17 de 19 en verde y faltaba Docker.
- **Hash:** `git hash-object` del `plan.md` en el árbol de trabajo da `ae6cd13…`, igual al pedido. El cambio no está commiteado: HEAD es `aa06941`, ya no `6e47d3e`.
- **Ruta local:** el directorio de revisión estaba vacío. Revisé el repo en `~/Desktop/projects-ai/ya-cayo`.
- **Dictado en el celular de Diego:** sigue pendiente, como en la ronda 1.
