# Verificación P1 · §7.1
Implementó: Codex · Revisó: Claude
Modelo: claude-opus-5-5 · Esfuerzo: high
Fecha: 2026-12-09
Hash revisado: d13742b61589aef2e654c9a160f481f8a90563fa
esfuerzo: high · P0/P1/P2: 0/2/0

## Veredicto
De los cuatro P1, §7.1 cierra dos (P1-3 y P1-4). Quedan dos abiertos (P1-1 y P1-2), los dos por un mismo hueco que §7.1 abre: una propuesta con dudas igual suma sus líneas a la cuenta.

## P1

**P1-1 · Sumar, no reemplazar: abierto**
- **Lo que sí queda cerrado:**
  - Las líneas se suman, con tope de 20 por producto.
  - `blocked = blocked || p.incomplete`, así que una propuesta limpia ya no desbloquea la cuenta.
  - La prueba `cashier.test.js:10` se extiende.
- **Contradicción nueva:** §7.1.1 suma las líneas de cualquier propuesta, aunque traiga dudas. Pero `voiceFlow` (`public/cashier.html:505-515`) fue escrito para reemplazar: ante una duda pide «Repite el pedido» y vuelve a proponer.
  - **Escenario:** el cajero dice «dos cafés y un pastel». Las reglas devuelven café ×2 con la duda «no reconocí: un pastel» (lo comprobé con `propose_by_rules`). Esa propuesta se suma: café ×2.
  - Luego repite «dos cafés y un pan», que llega limpia y también se suma: café ×4 y pan ×1.
  - La cuenta sigue bloqueada, así que la voz no cobra. Pero la única duda que se ve es la del pastel. Tras «Confirmar ticket», con los botones se cobran 2 cafés de más.
  - Es el mismo estándar con el que la revisión calificó P1-1: «se ve en pantalla» no basta.
- **Agravante:** `voiceFlow` sale del ciclo con `!p.incomplete`, no con `!blocked`. Si la cuenta ya estaba bloqueada, pregunta el método y la confirmación y luego cancela («Cobro cancelado»). No cuesta dinero, pero confunde.
- **Arreglo (anexar a §7.1.1):**
  - Una propuesta con `incomplete` no toca `qty`. Solo muestra las dudas y las líneas reconocidas.
  - Opcional: un botón «Agregar lo reconocido», que cuenta como decisión explícita.
  - Así la repetición por voz parte de la cuenta anterior. El acumulado `blocked = blocked || …` se mantiene para `edit()` y para un catálogo que cambió.
  - `voiceFlow` sale del ciclo solo si `!blocked`; si sigue bloqueada, dice «Hay dudas: revisa el ticket».
  - **Prueba:** «dos cafés y un pastel» deja la cuenta igual; luego «dos cafés» da café ×2, no ×4.

**P1-2 · «Quita…» se vuelve «agrega»: abierto**
- **Lo que sí queda cerrado:**
  - La resta solo cuenta si el verbo va al inicio.
  - Un verbo de resta en otra posición no cambia nada.
  - La resta es atómica.
  - El servidor marca la duda «¿quitar o agregar?».
- **Hueco 1, por P1-1:** la bandera del servidor solo marca `incomplete`, y por §7.1.1 la caja igual suma esas líneas.
  - Comprobado por reglas: «saca el café» devuelve café ×1 con la duda «no reconocí: saca», y «no quiere el pan» devuelve pan ×1 con la duda «no reconocí: no quiere».
  - Si después se repite «quita el pan», la cuenta queda en pan ×1 cuando debía quedar en 0.
- **Hueco 2, por el paso `next`:** el paso que agrega §7.1.3 invita a contestar «no».
  - **«no quiere el pan»:**
    - En el navegador no es un verbo de resta: la lista exige `ya no (quiere|quiero)`.
    - Tampoco es solo «no», así que va como pedido.
    - El servidor no lo marca: el `no` suelto no está en la lista.
    - Con IA, lo esperable es pan ×1 limpio, que se **suma sin bloquear**.
  - **«no, quita el pan»:** §7.1.3 no dice qué gana, «no» (preguntar el método) o la resta. Si gana «no», el pan se queda en la cuenta.
  - La lista cerrada tampoco cubre «saca/sácale» ni «ya no lo quiere».
- **Arreglo:**
  - **En `next`:** «no», «no gracias», «nada más» y «es todo» valen solo como frase completa.
    - Si la frase empieza con un verbo de resta, es resta.
    - Cualquier otra frase con `\bno\b`, o con un verbo de resta en otra posición: no cambia nada y pide decirlo como «quita …».
  - **En el servidor:** una bandera más amplia que la lista del navegador, porque un falso positivo solo cuesta una duda: `\bno\b|\bsin\b|\bmenos\b|\bquit\w*|\bsac\w*|\belimin\w*|\bborr\w*`.
  - Con el arreglo de P1-1, un texto marcado no suma nada.
  - **Pruebas:** en `voice.test.js`, «no quiere el pan», «no, quita el pan» y «saca el café» dejan la cuenta igual. En `test_agent.py`, «no quiere el pan» y «saca el café» dan `incomplete`.

**P1-3 · Gramática de la voz del catálogo: cerrado**
- §7.1.4 define todo lo que pedía la revisión:
  - **Cortes:** antes de cada verbo, no por coma ni por «y».
  - **Precio:** lo que sigue al último « a ». Fallan las palabras sobrantes, «28 50», «1,000» y cualquier valor fuera de 0.01–1000, que es el mismo tope que el servidor (100000 centavos).
  - **Producto:** solo el nombre exacto o su plural, nunca subcadena, contra las filas del borrador. Fallan «agrega» de algo que ya existe y el precio de algo que no existe.
  - **Comando atómico**, y se escribe el precio canónico.
- Revisé las frases ambiguas y todas fallan sin cambiar nada; ninguna da un precio equivocado:
  - «sube el café a 28 y el té a 20»
  - «pon la coca a 600» con «Coca 600» en el catálogo
  - «agrega té a la menta»
  - «Coca 600 a 25», que sí funciona bien
- **Ajuste menor, no bloqueante:** acotar «con N centavos» a N de 1 a 99. Sin el tope, «28 con 150» podría dar $29.50.

**P1-4 · Pruebas fijadas: cerrado**
- §7.1.6 extiende `cashier.test.js`, `voice.test.js` (los stubs del `vm` y los casos que pedía la revisión) y `test_agent.py`, y conserva las listas exactas de `said` y la regla de tarjeta.
- Comprobé que el arranque no abre Productos: `editCatalog` solo corre desde `setTab('productos')` (`cashier.html:204`). Así, «nada nuevo de DOM al arrancar» es una restricción que se puede cumplir, y `cashier-sale.test.js` puede quedar igual.
- Las respuestas actuales de las pruebas («CoDi», «efectivo», «tarjeta») son métodos válidos en el paso `next`, así que las aserciones de lo dicho siguen valiendo.
- **Al arreglar P1-1:** el cambio debe vivir entre `let agentInfo` y `function paintAgent`, el bloque que corta `cashier.test.js`. Si no, esa prueba deja de cubrir la decisión.

## NO VERIFICADO
- **Respuesta de la IA:** que `mistral-nemo` devuelva pan ×1 limpio para «no quiere el pan» o «saca el café» es una inferencia a partir del prompt (`backend/agent.py:25`). No hice la llamada.
- **`node --test`:** 17 de 19 pasan. Fallan las 2 de `secrets-sweep` por el sandbox (no deja leer `.env` ni escribir en el `TMPDIR`). Como el cambio solo toca `plan.md`, las pruebas no cambian.
- **`sh scripts/py-test.sh`:** no corrió, por la misma falta de Docker y de escritura que en la revisión anterior.
- **Dictado en el celular de Diego:** si escribe «$28.50», «28 pesos» o palabras. Con la gramática de §7.1.4, «a 28 pesos» falla sin cambiar nada. No es error de dinero, pero puede volver la función casi inútil.
- **Hash:** coincide con `git hash-object` del `plan.md` en el árbol de trabajo. El cambio todavía no está commiteado: HEAD es 6e47d3e.
