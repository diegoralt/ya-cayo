# Síntesis · fase 1 (agente-v2)

## Índice
- `intent.md` (manda; revisado tras la fase 1, hash 71e4458…) · `revision-claude.md` y `revision-codex.md` (antecedentes, sobre el hash 7b2b225…).

## Coincidencias
- Catálogo hoy solo en cliente y monto tomado del cliente (`server.js:74-81`, `caja.html:261`): el «servidor recalcula» exige catálogo en servidor.
- «Tope de uso» no basta: falta presupuesto de la key. Inyección/validación de salida; dictado = teclado del móvil; modelo y proveedor por definir; mock no acredita OpenRouter.

## Solo Codex
- Respaldo por reglas falla el ejemplo literal (`pan: 1`); corpus con esperados. XSS por nombres de catálogo. Qué datos salen a OpenRouter. Respuesta tardía no pisa ticket editado. Límite de gasto nativo de la key de OpenRouter.

## Desacuerdos con la decisión de Diego
- Ninguno material. Ajuste: el cajero edita cantidades, no precios; el modo demo pasa al servidor.

## Mapa hueco → verificación (el plan lo asigna a hitos)
| Hueco | Verificación |
|---|---|
| Monto desde cliente/LLM | prueba: POST con monto manipulado no cambia el QR de líneas |
| Presupuesto/PIN | prueba: sin PIN 0 llamadas; tope agotado → 429/manual; sobrevive reinicio |
| Inyección/XSS | corpus + nombre `<img onerror>` |
| Datos a OpenRouter | prueba con valores centinela |
| Compatibilidad real | corrida real acotada (manual, con presupuesto) |

## 2026-12-01 · reescritura sobre Postgres
- **Manda:** `intent.md` (con la actualización del 2026-12-01) y, tras aprobarse, el nuevo `plan.md`. Antecedentes: el `plan.md` del 15-nov (sobre SQLite) y `review-options-codex.md`.
- **Fase 1 sobre la actualización:** no se repite como revisión a ciegas aparte. La actualización solo añade el encuadre de valor y la elección de Diego, y ambas salen de la refutación de Codex del mismo día (`review-options-codex.md`, 0/2/5, aceptada completa). Los criterios de «terminado» no cambian. La fase 2 relee el intent completo.
- **Huecos nuevos de la refutación → plan:**

| Hueco | Paso del plan | Verificación |
|---|---|---|
| El navegador fija el monto (`cashier.html` trunca a $50; `server.js` acepta `amount`) | H1 | POST con monto manipulado no cambia el QR de líneas |
| Presupuesto y mutex en serverless (sin SQLite ni memoria) | H3 sobre `limits` | reserva atómica y liberación condicionada con dos conexiones |
| Promesa universal de cobro | H6 (README y entrega) | texto con alcance condicionado |
| Esfuerzo de A subestimado | Hitos con línea de corte (H1 se entrega aunque no llegue la IA) | calendario en el plan |
