# Guía de textos (UX writing) · Ya Cayó

Aplica a caja, pagador, voz, login y correos. Los textos de dinero conservan su significado; se cambia forma, orden y tono.

## Voz
- Tuteo, frases cortas, verbo primero («Registrar pago en caja», no «Pagó de otra forma»). Sin emojis en títulos de estado (⏳ ⚠ ✔ ✖); el color y la píldora ya dicen el estado.
- Título = qué pasa (≤ 6 palabras). Subtítulo = qué hacer o qué sigue (1 frase). Un error dice causa + salida: «No hay conexión. Reintentamos solos; espera antes de entregar».
- Sistema en plural («No pudimos…»); asistente de voz en singular («No te escuché»). Nunca culpar a la persona.

## Glosario (un término por idea)
| Usar | En lugar de |
|---|---|
| producto(s) y precios | catálogo, ítem |
| monto | importe |
| cobro (el intento de pago) · venta (la cuenta) | mezclar ambos |
| revisar | consultar, verificar (salvo «confirmado por el servidor») |
| borrador de productos | borrador |
| pagos por revisar | incidencias |
| «Guardar» (botón) | «Guardar productos» en los mensajes (hoy el botón dice «Guardar» y los avisos dicen «Guardar productos») |

## Intocable (significado y frase)
«Una captura de pantalla no cuenta como pago», «no pidas otro pago», «no vuelvas a pagar», «no entregues…», «Devolución: registro manual», «confirmado por el servidor», «no verificado», «Por reglas, sin IA», «Total de la cuenta (ilustrativo)». Tests: `money-copy.test.js` y los de estados.

## Informativo → ⓘ
Avisos de IA/voz/foto (decisión de Diego), «¿Cómo dictar?», «Nada cambia hasta guardar», 2.ª frase de la ayuda del QR. Visible siempre: lo que protege dinero y lo simulado.

## Alcance del barrido (aplicado el 15-dic)
Aplicado en `public/cashier.html` y `public/pay.html` (estados, errores de red, vacíos, botones, glosario). `voice.js` e `infra/stack.py` sin cambio. Los avisos largos de seguridad se conservan tal cual.

## Alcance planeado
`public/cashier.html` (~175 textos), `public/pay.html` (~45), `public/voice.js` (mensajes), `infra/stack.py` (asunto y cuerpo de correos). Sin `backend/`. Inventario: salida de la extracción en la sesión; el PR muestra antes/después de cada texto cambiado.
