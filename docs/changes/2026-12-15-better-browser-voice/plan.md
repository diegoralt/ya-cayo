# Plan: voz más natural en la caja

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-15 por Diego
- **Revisado por:** codex · review-plan-codex.md (40cb8b97)
- **Presupuesto:** una pasada por fase (entrega hoy)

Solo `public/cashier.html` y `test/voice.test.js`. Sin backend, dependencias ni permisos nuevos.

- `utter(txt)`: crea la lectura con `lang: 'es-MX'` y, si hay voz en español, la asigna (voz e idioma).
- Selección: idioma es-MX > es-US > es-419 > otro `es` (normalizando `_`); dentro del idioma, nombre con
  natural/neural/online/google/premium/enhanced/mejorada, luego `localService`; empate: orden del equipo.
  Se admiten voces remotas del navegador. Sin `getVoices` o sin español: como hoy.
- Fallo: un `onerror` distinto de `canceled`/`interrupted`, o el timeout de `say`, descarta las voces elegidas
  para el resto de la sesión (vuelve la predeterminada). `say` sigue resolviendo `false` y `sayOrStop` detiene.
- `speak()` (avisos) y `say()` (diálogo) usan `utter`.

Se verifica con `node --test && sh scripts/py-test.sh`: selección, lista vacía y luego llena, fallo de la voz
tras lecturas correctas (no crea cobro y la siguiente usa la predeterminada). Manual: escucha de Diego en su celular.

Compuerta: merge y `cdk deploy` con aprobación de Diego, luego `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`.
Reversa: redesplegar el commit anterior.

## Hitos
- [x] H1 La caja lee con la voz preferida y el fallo no permite confirmar · valida: `node --test && sh scripts/py-test.sh`
