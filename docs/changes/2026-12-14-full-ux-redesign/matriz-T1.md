# Matriz T1 · base común (tokens, paleta A pizarra)

- **SHA del código bajo prueba:** `83fbd9c` (rama `feat/ux-h0-baseline`). SHA desplegado: ninguno (sin despliegue).
- **Alcance:** solo `:root` y colores fijos pasados a tokens en `public/cashier.html` y `public/pay.html`. Sin cambios de textos, estados, lógica, backend ni API.
- **Entorno:** emulador Pixel_9_Pro (Chrome, CDP 9222), fixture `test-support/visual-fixture.mjs` en 8099. NO VERIFICADO: celular de Diego, producción, Cognito, voz, lectores de pantalla, pago real.

| # | Verificación | Entrada | Esperado | Observado | Estado |
|---|---|---|---|---|---|
| 1 | Recorrido básico (creación → monto/titular → QR → confirmación → entrega única) | No aplica por código: la tanda no toca lógica ni textos | Sin cambios de comportamiento | Cubierto por `node --test` completo (cashier-sale, payment-states, pay, certainty) en verde | **Abierto (P2 de Codex):** el fixture no enlaza un cobro creado con su página de pago; el recorrido conectado no se puede reproducir ahí. **Hueco aceptado para T1** (la tanda solo cambia colores; Diego, 2026-12-14). El fixture conectado y la prueba de titular en la caja pasan a T2 |
| 2 | Estados de dinero (vencido, tardío, duplicado, importe distinto, pagado) | Fixture `/pay/{waiting,expired,paid,duplicate,late,invalid,...}` | Mismos textos y estados; solo cambia el color | `test/money-copy.test.js` y render de los 11 estados sin hallazgos nuevos; capturas locales (no versionadas) | OK en fixture |
| 3 | Render a 390 px | `visual-check.mjs` | Sin desbordes, contraste ≥ 4.5:1 | 2 hallazgos previos: AU-12 («sitio de CoDi» 195×16) | Sin hallazgos nuevos |
| 4 | Render con zoom 200 % | `visual-check.mjs --zoom 2` | Igual | 4 hallazgos previos: AU-12 y AU-09 (`input` 23×48, «＋ Agregar producto» se parte) | Sin hallazgos nuevos; se corrigen en T2/T3 |
| 5 | Contraste de tokens | `test/design-tokens.test.js` | texto ≥ 4.5:1, acento ≥ 3:1, tokens idénticos | Pasa, ahora incluye bordes de estado ≥ 3:1 y borde de campos (`--ctl`) (tras P2-1 de la revisión previa) | OK |
| 6 | Foco y teclado | Superficies modificadas: solo color | No hay cambios de foco/orden | NO VERIFICADO con teclado en esta tanda; `visual-check` no mide foco visible. El color del foco (`--ac`) sobre fondo mantiene ≥ 3:1 | Pendiente (T5 repite la pasada completa) |
| 7 | Resultado financiero fallido | n/a | Bloquea y activa reversa | Ninguno observado | OK |
| 8 | `cdk diff` | Antes de desplegar | Solo código de la Lambda | Aún no corrido (requiere aprobación de Diego) | Pendiente |

**Revisión previa de Codex (informe local `.claude/reviews/1bf9355….md`, 0/0/3):** P2-1 bordes de estado → corregido; P2-3 titular y monto → corregido en el pagador (`test/pay.test.js`), falta el lado de la caja; P2-2 fixture conectado → aplazado a T2 con aceptación de Diego.

**Prueba manual de Diego (pendiente):** abrir el pagador y la caja en su celular, comprobar legibilidad, el acento azul en botones y que «Pagado» siga siendo lo único verde.
**Reversa:** redesplegar `1c17887`.
