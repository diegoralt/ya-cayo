# Plan: correcciones de la auditoría de seguridad (11-dic-2026)

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-11 por Diego
- **Revisado por:** Codex · `review-plan-codex.md` (hash revisado `d82ede693284091c81a215195de4f0a66f564f82`; 0 P0/P1, 5 P2 incorporados abajo)
- **Presupuesto:** Codex ≤ 5% semanal · Claude ≤ 3M de peso, contados desde el intent

## Context
La auditoría por 4 perfiles (Claude + Codex a ciegas, refutación cruzada) no halló pago falso, cobro doble ni fuga entre negocios. Quedan 10 hallazgos de severidad media a baja. Diego pidió «avanzar con todas las correcciones». Entrega: 15-dic 23:59; la caja sigue congelada salvo bloqueantes, así que cada cambio es mínimo y con prueba. Rama `fix/security-audit-fixes`, un PR. Detalle por hallazgo: `synthesis.md`.

Decisiones de Diego (11-dic): **#3** ruta propia para el webhook; **#6** sanear el árbol ahora (el historial de git no se reescribe); **#9** solo documentar.

## Cambios (por hallazgo)
**Plugin WooCommerce** (`wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php`, prueba `wordpress/tests/plugin-test.php`)
- #1 `yacayo_call`: si `api_base` no empieza por `https://` devuelve `array(0, null)` sin enviar nada.
- #2 `yacayo_complete`: dentro del bloqueo exige también `get_order_key() === $p['orderKey']` y `get_payment_method() === 'yacayo'` (FakeOrder ya los expone).
- #7 `wordpress/README.md` → Límites: un comprador puede ocupar los 3 cobros vivos; el mostrador queda sin QR hasta que vencen.

**Backend** (`backend/`, pruebas en `backend/tests/`)
- #10 validación 4xx en vez de 502: `catalog._qty` captura `OverflowError` (int enorme); `router.ORDER`/`PAYMENT` acotan longitud (`\d{1,12}`, `[\w-]{1,64}`); `reconciliation.verify` exige `ts.isascii()` y compara firmas como bytes (`compare_digest(s[3:].encode(), expected.encode())`).
- #10 cabeceras en `router.SECURITY`: `strict-transport-security: max-age=31536000` (sin `includeSubDomains`) y `permissions-policy: geolocation=(), payment=(), usb=()` (cámara y micrófono siguen permitidos: la voz y la foto los usan). La CSP con `unsafe-inline` se documenta, no se cambia (reescribir las páginas está fuera de alcance).
- #8 `/api/day`: misma caché de `METRICS_TTL_S` que métricas, invalidada por `stale()` en todo POST; sin truncar resultados. El costo en frío (leer el historial del día) se acepta y se documenta.
- #5 `router._load`: el contexto principal vence a los `MERCHANT_TTL_S` (300 s) y se reconstruye; si SSM falla mantiene el anterior 60 s más y lo registra (no deja la caja sin servicio). `_app` sin clave `exp` (pruebas) no vence. Costo: ≈4 lecturas SSM/KMS por instancia cada 5 min (≈ +$0.05/mes, dentro de lo que el README ya estima).

**Infra** (`infra/stack.py`, `infra/tests/test_stack.py`, `infra/README.md`)
- #4 tabla: `point_in_time_recovery=True` y `deletion_protection=True` (no reemplazan la tabla).
- #3 rutas explícitas `POST /webhook` y `POST /webhook/{merchant}` (mismo router, sin autorizador) con límite propio de 2 req/s y ráfaga 10 vía `route_settings` del stage; se actualiza `test_cashier_api_needs_a_jwt…` y se añade prueba de los límites. El peor caso de costo de `infra/README.md` se recalcula y se anota.
- #9 `infra/README.md`: un negocio apagado deja de entrar al barrido; sus QR emitidos se siguen pagando por webhook y lectura.
- **Despliegue: fuera de este PR.** Tras el merge: `cdk diff` (debe mostrar solo PITR, protección de borrado, 2 rutas y su throttle), luego `cdk deploy` y `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`, cada uno con aprobación de Diego.

**Repo público (#6)**: en el árbol actual, reemplazar por marcadores (`<ref-supabase>`, `<usuario-iam>`, `<perfil-cli>`) el ref de Supabase, el nombre del usuario IAM administrador con su perfil de CLI y el fragmento del grupo de WhatsApp de los organizadores (`docs/changes/2026-11-15-hosting-vercel/*`, `docs/changes/2026-12-01-wordpress-bounty/organizers.md`). Localizar con `git grep` antes de editar; cambia solo esas líneas. El historial sigue conteniéndolos y el correo en 243 commits no se toca: se declara.

## Hitos
- [x] H1 Plugin #1 y #2 con prueba que falla sin el arreglo · valida: `docker run --rm -v "$PWD/wordpress:/w:ro" php:8.3.14-cli php /w/tests/plugin-test.php`
- [x] H2 Backend #10 (validación y cabeceras) con pruebas · valida: `sh scripts/py-test.sh`
- [x] H3 Backend #5 (rotación, instancia caliente, HTTP y barrido) y #8 (caché de `/api/day`) con pruebas · valida: `sh scripts/py-test.sh`
- [x] H4 Infra #4, #3 y #9 con pruebas de plantilla y `cdk synth` · valida: `sh scripts/py-test.sh`
- [x] H5 Saneo #6 y documentación #7 · valida: la comprobación local de H5 (punto 5 de «Ajustes de la fase 2») sale 0, y `sh scripts/secrets-sweep.sh`
- [ ] H6 Verificación completa y revisión previa de Codex (`pre-push-review.sh --change docs/changes/2026-12-11-security-audit-fixes --effort high`) · valida: `node --test && sh scripts/py-test.sh`

## Verificación end-to-end
`node --test && sh scripts/py-test.sh` en verde, `sh scripts/secrets-sweep.sh` sin hallazgos; arnés local (`scratchpad/audit/local_server.py`): repetir las peticiones de los hallazgos #10 y comprobar 4xx y cabeceras; WordPress local: pedido de $0.01 pagado de nuevo con el plugin corregido (https). `cdk diff` solo con tu aprobación.

## Presupuesto y riesgos
- Riesgo mayor: #5 toca la carga de credenciales de la Lambda; mitigado con retención del contexto anterior ante fallo de SSM y prueba de instancia caliente. Vuelta atrás: desplegar `e77fe74`.
- Revisión previa: tope de 3 rondas.

## Ajustes de la fase 2 (Codex, P2; incorporados)
1. **Refresco de #5 acotado:** el cliente SSM de `_load` usa `Config(connect_timeout=2, read_timeout=4, retries={"total_max_attempts": 2})`; el contexto anterior se conserva hasta completar todas las lecturas; tras un fallo no se reintenta antes de 60 s; los logs llevan solo el tipo de excepción. H3 prueba excepción inmediata **y** SSM lento, y que la rotación entra por HTTP y por `handler({"action": "sweep"})`, sin reutilizar `_app` inyectado. Se reconstruye `_app` completo (no solo `http`: `context("")` cierra sobre el cliente pey).
2. **#10 también en el importe manual:** `_js_round_cents` captura `OverflowError` y devuelve el rechazo habitual (400); regresión HTTP en H2 con importe entero enorme, además de cantidad, precio, id, token y firma/marca de tiempo Unicode; cabeceras comprobadas en éxito, error y estáticos.
3. **Corte de emergencia (#3):** los dos overrides de webhook toman su límite de la misma constante `THROTTLE`, de modo que ponerla en cero corta también esas rutas; `infra/README.md` (procedimiento de corte y peor caso de costo, sumando ambas rutas) se actualiza antes de cualquier despliegue, con prueba de plantilla del modo de corte. Las rutas añaden dos `AWS::Lambda::Permission`: la revisión de `cdk diff` los espera. `route_settings` va en el `CfnStage` subyacente (`stage.node.default_child`), con las claves exactas `POST /webhook` y `POST /webhook/{merchant}`.
4. **`/api/day`:** caché propia (no el valor de métricas), TTL 30 s, invalidada con `stale()`; el costo en frío incluye recorrer todos los registros manuales históricos (`core.py` `orders_since`/`RECORD`); se acepta y se documenta, con prueba de reutilización, invalidación, cambio de día y resultados completos.
5. **H5 comprobable:** los valores a sanear (ref de Supabase, usuario IAM y perfil de CLI, fragmento del grupo) se listan solo en un script local fuera del repo (`scratchpad`), que falla antes del saneo y pasa después, sobre `git grep` de todo el árbol (incluidos archivos nuevos y esta carpeta). Este plan no los repite.

## Pruebas por hito (que fallan sin el cambio)
H1 cero llamadas con base sin HTTPS; clave o método cambiados tras `GET_LOCK` no completan y liberan el bloqueo. H2 casos de #10 y cabeceras. H3 rotación, TTL, fallo y lentitud de SSM, cachés. H4 valores exactos de PITR y protección, misma tabla y `Retain`, rutas sin JWT, overrides y modo de corte; #9 solo documentación. H5 script de saneo y documentación de #7. H6 verificación conjunta y revisión previa (compuerta, no sustituye H1–H5).
- 2026-12-11: revisión previa, ronda 1 (0 P0/P1, 2 P2): la caché de `/api/day` también vence al cambiar el día de Ciudad de México; las lecturas de SSM del refresco quedan en ≤ 6 s en total (1 s de conexión + 1 s de lectura, sin reintentos) y una prueba liga esa cota a `BUDGET_S` y a la paginación de pey.

## Primer despliegue (2026-12-11)
- El primer `cdk deploy` falló: el stage actualizaba `RouteSettings` de `POST /webhook` y `POST /webhook/{merchant}` mientras se creaban esas rutas, y API Gateway respondió 404. La reversa también falló en `Stage` y `Table`; se cerró con `continue-update-rollback --resources-to-skip Stage0E8C2AF5 TableCD117FA1` (pila en `UPDATE_ROLLBACK_COMPLETE`, `/health` en 200 todo el tiempo).
- Estado en vivo tras la reversa: stage con el throttling anterior y sin rutas nuevas; tabla con protección contra borrado ya activa y recuperación a un punto en el tiempo apagada (el siguiente deploy la reconcilia).
- Corrección: `stage.node.add_dependency` sobre las dos rutas, con prueba de plantilla que falla sin ella.
