# Plan: T7 · dirección visual B (Fintech limpio) en caja, pagador, login y correos

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-14 por Diego (plan mode)
- **Revisado por:** Codex · review-plan-codex.md · hash revisado f636b251b702ab587e1c3542aec04b563e1e1c89 (0 P0/P1, 5 P2 incorporados abajo)
- **Presupuesto:** Codex ≤ 10% semanal · Claude ≤ 3M de peso, contados desde el intent

## Context
Diego eligió B tras T1–T6 porque la app seguía viéndose anticuada; pidió alcance acotado + login Cognito y correos acordes (`intent.md`). Sin Manrope real (decisión de Diego): no se toca `backend/` (CSP); se declara `Manrope` con respaldo `ui-rounded, system-ui`. Sin login propio. Nada cambia en lógica, API ni significado de textos de dinero.

## Archivos
- `public/cashier.html`, `public/pay.html`: mismo `:root` (lo exige `test/design-tokens.test.js`) y CSS; marcado mínimo para tarjeta héroe, tiles con icono y recibo.
- `infra/stack.py`: `login_style()` (colores B), plantillas de correo HTML; `infra/logo.svg` (rect índigo `#4538D6`).
- `infra/tests/test_stack.py`: marcadores exactos por correo.
- `.claude/STATE.md`, `docs/changes/2026-12-14-full-ux-redesign/aceptacion.md`, `matriz-T5.md` f.7, `matriz-T6.md` f.8: pendientes H6 (solo docs).
- Reusar: tokens `:root` y semánticos ok/warn/bad intactos («pagado» sigue siendo el único verde fuerte), `.cab b`/`.total` (total), `#payMethods` (OB-06: tres métodos con el mismo peso), `.ticket`/`.sello` del pagador.

## Diseño (tokens nuevos)
`--ac:#4538D6`, `--acd:#3328A8`, tinta índigo oscuro, fondo `#f4f5fb`, `--red:Manrope,ui-rounded,system-ui,sans-serif`, radios 16 px, píldoras en estados. Contrastes ≥ 4.5:1 texto / 3:1 acento (los valida el test de tokens; si falla, se oscurece el token, no se baja el listón).

## Hitos
- [x] H1 Tokens en AMBAS páginas (`:root` idénticos, contrastes sin rebajar) + tarjeta héroe del total en la caja (componente de total sobre `--ac`, texto blanco) · valida: `node --test test/design-tokens.test.js test/cashier*.test.js test/money-copy.test.js`
- [x] H2 Tiles iguales con icono SVG en línea (CoDi/efectivo/transferencia; el texto de los botones y su `id` no cambian) · valida: `node --test test/payment-methods.test.js test/cashier*.test.js`
- [x] H3 Pagador: CSS y marcado del recibo claro al pagar (`.ticket`/`.sello` en B, textos intactos) · valida: `node --test test/pay.test.js test/design-tokens.test.js test/money-copy.test.js`
- [x] H4 Render y recorrido: móvil 390 px, escritorio, zoom 200 %; se LEEN los hallazgos (los scripts salen 0 siempre) · valida: `visual-check` (viewports 390 y escritorio, `--zoom 2`) y `connected-flow` con fixture/CDP según el STATE, más un verificador que sale ≠0 ante hallazgos no aceptados o importes/estados distintos (excepciones «wrap» conocidas de matriz-T6) + lectura manual de capturas locales (no se suben)
- [x] H5 Login y correos: `login_style()` en índigo (botón, enlaces, fondo, logo nuevo; tipografía nativa, límite declarado) y correos HTML con estilos en línea, pila de sistema, invitación con `{username}` y `{####}`, código/recuperación solo `{####}` (cuidar llaves dobles en f-string) · valida: `sh scripts/py-test.sh` (test nuevo de marcadores exactos por tipo) y `cd infra && npx cdk synth` sin error (no prueba que Cognito acepte cada opción: eso lo prueba la captura real tras el deploy)
- [x] H6 Pendientes de H6 en docs (filas «Pendiente», OB-06, fila T6) · valida: `! grep -q "pendiente de merge" docs/changes/2026-12-14-full-ux-redesign/aceptacion.md` más lectura de matriz-T5 f.7 y matriz-T6 f.8 (se conservan como «Pendiente» las verificaciones reales aún no hechas)
- [x] H7 Verificación completa (`secrets-sweep.sh` lee `.env`: lo corre Diego antes del push, no Claude) · valida: `node --test && sh scripts/py-test.sh` y `sh scripts/secrets-sweep.sh`

H5 y H7 son obligatorios para cerrar el intent; si falta tiempo, esos criterios quedan pendientes o Diego cambia el alcance por escrito. Todo llega a producción con un solo `cdk deploy`.

## Compuerta
Revisión del plan (Codex) → implementar → `pre-push-review.sh --change docs/changes/2026-12-14-visual-b-fintech --effort high` (auth/Cognito + dinero) → PR en español con enlace a la carpeta → `~/.claude/bin/pr-close` (merge: aprobación de Diego) → `cdk diff` mostrado a Diego → `cdk deploy` solo con su aprobación (perfil `yacayo`) → `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`. Deploy verificado antes de las 16:00 del 15-dic; reversa = redesplegar `ce974f1`.

## Verificación de «terminado» (intent)
- Caja/pagador en B: H1–H4. Login: `cdk diff` de `CfnManagedLoginBranding` + captura de la página de login real tras el deploy (opciones ignoradas por Cognito no cuentan como cumplidas). Correos: test de marcadores + envío real a su correo (invitación y recuperación) por Diego; si no, NO VERIFICADO.
- Sin cambios en `backend/` (`git diff --exit-code origin/main -- backend/`) ni en textos de dinero (`money-copy.test.js`).
- Presupuesto: sin tope extra; cuota Codex alta → una pasada acotada por fase.
- 2026-12-14: P2 de Codex incorporados (tokens en H1, icono CoDi, verificador H4, grep H6, H5 obligatorio)
