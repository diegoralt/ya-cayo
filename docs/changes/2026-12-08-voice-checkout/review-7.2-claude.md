# Revisión de la implementación: §7.2 y diff del backend

- Revisó: Claude (autorrevisión; sin revisión de Codex por cuota agotada) · 2026-12-10
- Alcance: `9f0c991..5cd3f30` (IA del catálogo y guardar por voz) y el diff `main..5cd3f30` de `backend/`, `infra/stack.py` y `public/pay.html`. `public/cashier.html` y `voice.js` solo en las partes de §7.2.
- P0/P1/P2: 0/0/1

## Hallazgo
- **P2 (hallado leyendo el código, no visto en el celular; corregido, sin desplegar):** `say()` se rendía a los 15 s fijos. Una lectura de varios cambios dura más, y guardar por voz (o confirmar un cobro) se detenía con «no pude leer en voz alta» mientras seguía hablando. No cobra ni guarda de más. Ahora el plazo crece con el texto; prueba en `test/cashier.test.js`.

## Comprobado
- Guardar por voz: escucha después de terminar de leer; exige la frase completa; compara el borrador leído; otro cambio obliga a releer.
- `/api/catalog/command`: detrás del PIN, cuerpo de 64 KB, mismo candado y presupuesto que la captura, validación todo o nada, nombre nuevo dicho en la frase, texto y borrador como datos.
- Un precio propuesto por la IA no se comprueba contra lo dicho: lo cubren la lectura completa y la confirmación.

## No cubierto
- Ruido fuerte (con ruido moderado Diego reportó que funcionó bien).
