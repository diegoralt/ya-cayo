Implementó: claude · Revisó: codex · modelo/esfuerzo: GPT-6 / medium
Fecha: 2026-12-15
Hash revisado: 8c56d4dce5a36ece8b509a008bd42b1290ba1bdd
esfuerzo: medium · P0/P1/P2: 0/0/3

## Veredicto

Intent viable con tres precisiones recomendadas antes del plan. El hash coincide. Revisión acotada de fase 1; leídos `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` y `docs/arranque.md`, además de la entrada y el código citado. Sin consultar otros informes.

## Bloqueantes (P0/P1: escenario → arreglo)

Ninguno identificado. El intent exige detener el cobro si falla la voz (`intent.md:13`); conservar la compuerta `sayOrStop` antes de escuchar y confirmar (`public/cashier.html:1662`, `public/cashier.html:1753`).

## Debería (P2)

1. **Definir la preferencia verificable.** `intent.md:11` no resuelve es-MX básica frente a otra variante española natural ni define cómo reconocer «natural». La API expone idioma, nombre y servicio local/remoto, sin indicador estándar de calidad ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice)). Fijar orden y desempate, reconocer nombres conocidos como heurística y conservar una alternativa para nombres desconocidos. Aclarar si admite voces remotas del navegador: «instalada» y excluir Polly no resuelven ese caso (`intent.md:1`, `intent.md:19`; [localService](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService)).

2. **Distinguir lista vacía inicial de ausencia permanente.** `intent.md:12` permite volver al comportamiento actual, pero no exige reevaluar cuando aparecen voces. Leer la lista al inicio y actualizar ante cambios, sin esperar indefinidamente ni repetir una frase en curso; aplicar la nueva elección a lecturas posteriores ([voiceschanged](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/voiceschanged_event)). Exigir la misma selección tanto en avisos como en el diálogo: hoy son rutas separadas (`public/cashier.html:803`, `public/cashier.html:1658`).

3. **Concretar la verificación del fallo y por plataforma.** El simulador actual falla desde la primera frase; no ejercita un total o una confirmación fallidos después de lecturas exitosas (`test/voice.test.js:123`, `test/voice.test.js:134`). Añadir esos casos, excepción y ausencia de eventos hasta el timeout, comprobando que no se escucha la confirmación ni se crea el cobro. Incluir pruebas de selección y lista tardía. Para la entrega, registrar una escucha manual en Chrome/Android, Safari/iOS y el navegador de escritorio de la demo, con versión y voces disponibles; lo no probado queda explícito. El criterio de fallo está en `intent.md:13` y su severidad en `intent.md:16`.

## NO VERIFICADO

- Audio real, voces expuestas, permisos/activación y comportamiento al volver del segundo plano en Android, iOS y escritorio. Un evento `onend` es la señal usada por el código (`public/cashier.html:1658`), no una medición de audibilidad.
- No ejecuté la suite ni validé implementación nueva o producción: esta fase revisa el intent y la cobertura existente.
