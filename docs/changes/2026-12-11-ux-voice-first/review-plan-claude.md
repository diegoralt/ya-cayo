# Revisión del plan · autoevaluación de quien implementa

Implementó: Claude (Sonnet 5.5) · Revisó: Claude (autoevaluación, sin leer review-plan-codex.md) · Hash revisado: 051296e9216f8d08a4a6c984e98d965319921c82
esfuerzo: medium · P0/P1/P2: 0/2/3

## Veredicto
Plan viable; dos riesgos de cobro a cerrar antes del código de H1/H3.

## Bloqueantes
- **P1 · Confirmación ampliada (cobra/cóbralo/cóbrale/cobrar).** «Cobrar» es también la palabra del propio cajero conversando («voy a cobrar»); la regla de frase completa de `voice.js:77` debe seguir exigiendo que la frase entera sea la confirmación (nada alrededor) y no aceptarla si el eco de síntesis del total aún suena. Arreglo: H1 prueba negativa explícita («voy a cobrar», «¿cobra comisión?», «no cobres») y la pregunta se lee siempre antes de abrir el micrófono.
- **P1 · Transcripción en vivo (H3).** `interimResults = true` no puede alimentar `parseIntent`: la decisión solo con el resultado final (`isFinal`). Prueba con reconocimiento simulado que un parcial «confirmo» sin final no crea cobro.

## Debería
- P2 · «La voz queda lista para la siguiente venta» (H3): debe pedir un toque o esperar «Hablar» tras cada cobro creado, para no abrir el micrófono solo en un mostrador ruidoso; decidir en H3.
- P2 · Franja «En espera» (H2): los segundos restantes dependen del reloj del cliente; usar el vencimiento que entrega el servidor.
- P2 · H6 guardado diferido: definir qué pasa si el catálogo cambia en otra caja antes de cerrar la venta (`catalog_changed` ya existe en `create()`).

## NO VERIFICADO
- Capacidad con 2 cobros vivos simultáneos más un tercero (solo se leyó `create()`, no se corrió `test_capacity.py`).
- Comportamiento de `SpeechRecognition` con `interimResults` en iOS Safari.
