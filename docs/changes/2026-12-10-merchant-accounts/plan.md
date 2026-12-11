# Plan: varios negocios con acceso propio

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-10 por Diego («sí, apruebo el plan, empieza H1»)
- **Revisado por:** Codex · `review-plan-codex.md` (hash `72930de6`, sin P0/P1; sus dos P2 incorporados como decisiones 11 y 12)
- **Presupuesto:** sin tope fijado por Diego

## Decisiones
1. **Negocio actual = identificador vacío.** Mismas llaves, contador, SSM (`/yacayo/*`), `/webhook`, `/api/store`, `/pay/<token>`. Sin migración.
2. **Negocios nuevos:** `Db(client, table, prefix="M#<id>#")` prefija toda PK (get/update/put/delete/query y t_*). Id `[a-z0-9]{1,12}`.
3. **Acceso:** Cognito (user pool, `AllowAdminCreateUserOnly`, cliente público, UI alojada con código + PKCE; recuperación incluida). API Gateway valida el JWT en `/api/{proxy+}`; `/api/payment/*` y `/api/store` quedan con rutas sin autorizador. El router exige `sub` en toda ruta de caja y lo busca en `USER#<sub>` (partición global) → negocio; sin asociación o negocio apagado, 403. El PIN deja de abrir la API (el parámetro se conserva para la reversa).
4. **Contexto por negocio** `{db, pey, webhook_secret, holder, charge_mode, agent}`, en caché por id con vigencia de 5 min. Secretos en `/yacayo/merchants/<id>/…` (SecureString). Credencial ausente = negocio apagado, nunca la de otro.
5. **Públicas:** webhook `/webhook/<id>`; enlace de pago `/pay/<id>.<token>` (la vista ya devuelve el token compuesto).
6. **Barrido:** recorre los negocios encendidos (tope 5) con un presupuesto total, empezando por uno distinto cada vez; el fallo de uno no detiene a los demás.
7. **Cupos e IA:** quedan por negocio al ir con prefijo. Tope total = 5 negocios × presupuesto actual, más el límite de la key de OpenRouter.
8. **Caja:** al entrar, salir o expirar la sesión se borra carrito, lista, borradores y métricas, y se descartan respuestas de la sesión anterior.
9. **Alta interna:** `scripts/merchant.py` (crear usuario, asociar `sub`, pedir credenciales sin eco, encender al final; repetible; apagar).
10. **Jurado:** un usuario propio asociado al negocio actual, entregado fuera del repo.

11. **Canje de Cognito (P2 de Codex):** `connect-src` permite solo el origen de Cognito; en el celular se prueban primer acceso, retorno a la caja y recuperación por correo.
12. **Carga (P2 de Codex):** se admiten 2 cajas a la vez; antes de H5, escenario de capacidad con dos negocios y ajuste del sondeo si hay 429.
13. **Acceso usable (Diego, 11-dic: «Si, avanza con la propuesta»):** managed login en español (`lang=es`) con los colores y el logo de la caja, plan ESSENTIALS (gratis hasta 10,000 usuarios activos al mes); correos de invitación y recuperación en español; botón «Salir» que borra el carrito y cierra la sesión de Cognito; sin redirección automática. El pool, el dominio y el cliente deben actualizarse sin reemplazo (verlo en `cdk diff`). Por confirmar en el despliegue: que acepte los ajustes de estilo parciales (si no: `use_cognito_provided_values=True`) y que la recuperación use el correo en español.
14. **H3, al implementar:** el titular que ve quien paga va en `/yacayo/merchants/<id>/holder` (sin él, negocio apagado; nunca el de otro). Un negocio apagado con `off` conserva su webhook y sus enlaces de pago: un QR ya emitido se puede pagar y el pago debe quedar registrado; no entra a la caja ni lo recorre el barrido. El barrido lee la lista `MERCHANTS` (la escribe `merchant.py`), y el alta rechaza un sexto negocio.

## Archivos
`backend/core.py`, `backend/router.py`, `backend/reconciliation.py`, `public/cashier.html`, `infra/stack.py`, `scripts/merchant.py` (nuevo), pruebas, `README.md`, `docs/entrega/descripcion.md` e `instrucciones.md`, `CLAUDE.md` (regla de presentación).

## Fuera
Registro público, pantalla de credenciales, panel, roles, plugin para negocios nuevos, migración de historial.

## Reversa
Redesplegar `114e64f`: los datos del negocio actual no cambiaron y el PIN vuelve a servir. Con negocios nuevos solo hay pruebas, sin cobros reales. Desde H2: `/yacayo/pin` debe seguir existiendo; el user pool queda huérfano (`RETAIN`) y un redespliegue posterior crea otro, con `sub` nuevos: hay que recrear y asociar los usuarios.

## Hitos
- [x] H1 (11-dic) Dos negocios aislados en la misma tabla y los datos actuales intactos · valida: `node --test && sh scripts/py-test.sh`
- [x] H2 (11-dic) La API de caja solo acepta una identidad asociada · valida: `node --test && sh scripts/py-test.sh`
- [x] H3 (11-dic) Cobro, webhook, pagador y barrido usan la credencial correcta, con cruces denegados · valida: `node --test && sh scripts/py-test.sh`
- [ ] H4 (12-dic) Entrada y salida en el celular, sin restos de la sesión anterior · valida: `node --test && sh scripts/py-test.sh`
- [ ] H5 (13-dic antes de 12:00) PR revisado, `cdk diff`, despliegue con sí de Diego, smoke, pago real de $0.01 con webhook y recorrido en el celular · valida: manual de Diego

## Producción
Compuerta: `cdk deploy` y parámetros SSM solo con aprobación de Diego.
