# Plan: pedidos de la tienda en la caja y catálogo compartido

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-15 por Diego (chat: «Avanza con las 2 completas asumiendo el riesgo»)
- **Revisado por:** una sola revisión acotada de Codex (`review-codex.md`, esfuerzo medium) sobre intent + este plan; por el corte de las 16:00 no hay fase 1 a ciegas separada ni verificación de cierre, y se implementa en paralelo.
- **Presupuesto:** revisiones de modelos altos acotadas; una pasada previa al push (`--effort medium`), máximo 2 rondas.

## Diseño
- **Backend, op `catalog`** (`backend/store.py`): en `handle`, tras verificar la firma y antes de validar order/total, `op == "catalog"` devuelve `load_catalog(db)` reducido a `{id, name, priceCents}` y `version`. Solo lectura; misma firma, ventana y secreto que `create`/`status`. Sin `store-secret` sigue 404.
- **Backend, `GET /api/store-orders`** (`backend/router.py`, con la sesión (JWT) como `/api/orders`): los cobros `wc-*` de `recent_orders(db, 50, consistent=False)` con QR, los 10 más nuevos, como `{id, concept, amount_cents, status, expired, expires_at, review}`; sin QR, transacciones ni token de pago. `/api/orders` no cambia (sigue sin listarlos).
- **Caja** (`public/cashier.html`): sección `#storeBox` «Tienda en línea» dentro de `#reports`, oculta si no hay pedidos; se pinta desde `refresh()` con una consulta aparte que, si falla, no marca la caja como caída. Texto por `textContent`.
- **Plugin** (`wordpress/ya-cayo-woocommerce`): `yacayo_call` acepta `op` sin pedido; `yacayo_catalog_valid($r)` (id `^[a-z0-9_-]{1,40}$`, nombre 1..80 sin etiquetas, precio entero 1..CAP); `yacayo_sync_products()` crea/actualiza `WC_Product_Simple` con meta `_yacayo_id`, publicado, sin tocar lo demás; botón «Sincronizar productos» en los ajustes (POST con nonce y `manage_woocommerce`).

## Hitos
- [x] H1 backend: op `catalog` y `GET /api/store-orders` con pruebas (firma mala 401, sin secreto 404, no lista pedidos del mostrador, sin sesión 401) · valida: `sh scripts/py-test.sh`
- [x] H2 caja: sección «Tienda en línea» con prueba · valida: `node --test`
- [x] H3 plugin: validación y sincronización con prueba en PHP · valida: `sh scripts/py-test.sh`
- [ ] H4 `verification:` completa, revisión previa acotada, PR en español
- [ ] H5 (con aprobación de Diego en cada paso) merge, `cdk diff`, `cdk deploy`, humo `sh scripts/py-test.sh --smoke https://pey.drkingsia.com`; reversa: redesplegar 82ec3e8

## Verificación
`node --test && sh scripts/py-test.sh`; humo tras el deploy. Sin WordPress real: la sincronización se prueba con stubs de WooCommerce; lo demás lo prueba Diego a mano.
- 2026-12-15: «Tienda en línea» consulta cada 30 s (presupuesto de 10 RCU, medido en test_capacity) y lee la ventana de 20 cobros de la caja.
