Implementó: claude · Revisó: claude (sesión nueva) · sonnet/high
Fecha: 2026-12-07
Hash revisado: 7890de4bae8d94f49d7f1916a381ef98deb4f957
esfuerzo: high · P0/P1/P2: 0/0/1

## Veredicto
Sin P0 ni P1 abiertos; queda un P2 parcial que no bloquea. El hash coincide; `drain.sql` revisado: `d8dc2217ab9318458eb7a1bfea0abfcb8bb6421f`.

Rondas previas: los tres hallazgos de Codex quedaron cerrados sobre el hash `43d2707a…`; ahí se abrieron un P1 y un P2 propios, que se verifican ahora.

- **P1 (cobros nuevos en Vercel después de la consulta): cerrado, siempre que la comprobación del paso 4 sea un 502.** Con 3 cobros vivos la caja responde 409 antes de tocar la tabla, y eso no acredita el `REVOKE`. El plan agrega el `REVOKE INSERT`, la comprobación en Vercel y el `GRANT` en la reversa. En local, con las migraciones, `src/` y el rol `ya_cayo_app`:
  - Cobro nuevo, reintento de uno existente, retoma de un intento atorado (vivo o vencido) y de uno en vuelo, con y sin cupo: 10/10 rechazados y ningún QR nuevo. El único `createQr` (`src/core.js:61`) va después del `INSERT`, que se exige aun con `ON CONFLICT`.
  - `POST /api/orders` responde 502 sin emitir QR. Webhook, lectura de la caja, `/reconcile` y `/deliver` siguen funcionando.
  - Una creación ya en curso al revocar sí termina con QR, pero su orden cuenta en `in_window` y bloquea la compuerta.
- **P2 (compuerta sin camino para destrabarse): cerrado en parte.** La segunda consulta lista los `id` que corresponden a los conteos y el plan dice qué ruta llamar; queda el caso de abajo.
- **Comando de recarga: cerrado.** Ya incluye `--profile yacayo` y `--function-name`.

## Bloqueantes
Ninguno.

## Debería

- P2 — **Una orden sin QR puede dejar la compuerta trabada.** El paso 4 manda resolver lo listado con `/deliver` o `/reconcile`, y el listado no muestra `qr_id`. `/reconcile` sobre una orden sin QR deja una fila en `pending_reconciliation` que no se borra (reproducido: `ok=false`, la fila queda) y no hay salida escrita. Falla cerrado, sin pérdida de dinero. Arreglo: añadir `qr_id` al listado; las filas `in_window` solo se esperan; `/reconcile` solo con `qr_id`; una fila pendiente de una orden sin QR se borra a mano.

## NO VERIFICADO

- Producción: no se consultó Supabase, Vercel, AWS, DNS ni pey, ni se leyó `.env*`. Que Vercel use `ya_cayo_app` sale de `docs/changes/2026-11-15-hosting-vercel/despliegue.md:57`; el plan lo comprueba al intentar un cobro.
- Que cambiar solo `--description` recicle las instancias de Lambda: no probado en AWS.
- El editor SQL de Supabase puede mostrar solo el resultado de la última consulta: para anotar los conteos, correr la primera por separado.
- La compuerta no demuestra que cada orden vencida se consultó: depende de dejar la caja abierta. Un pago sin webhook y sin lectura en su ventana daría 0/0/0 (fallo doble, ya existente hoy en Vercel).
- No se corrieron las suites ni el ensayo de 36 min; las comprobaciones usaron un Postgres desechable (ya eliminado) y un pey simulado.
