Implementó: Claude · Revisó: Claude (informe del implementador, fase 1) · claude-sonnet-5-5
Fecha: 2026-12-10 · Hash revisado: 3904d8f8a16407cd32a723e0f55e76bd6430c517
esfuerzo: high · P0/P1/P2: 0/4/2

## Veredicto
Viable antes del corte solo si no se migran datos y el alta es manual.

## Bloqueantes
- P1: mover la partición actual a un prefijo arriesga ventas y cobros vivos → la instalación actual queda con prefijo vacío; solo los negocios nuevos llevan `M#<id>#`, aplicado dentro de `Db` (`backend/core.py:44`), no en cada llamada.
- P1: `_load` crea un solo cliente de pey, un secreto y un PIN (`backend/router.py`) → resolver el negocio por petición y construir esos tres por negocio desde SSM `/yacayo/m/<id>/`.
- P1: `/webhook`, `/pay/<token>` y el barrido no saben de qué negocio son → webhook `/webhook/<id>`, enlace de pago con el id del negocio y barrido que recorre los negocios sin que uno agote el tiempo de los demás.
- P1: con correo y contraseña, el negocio debe salir del token verificado en el servidor, nunca de un parámetro del cliente → Cognito sin auto-registro, autorizador JWT o verificación en la Lambda.

## Debería
- P2: el límite de intentos del PIN (`count_failure`) deja de aplicar al entrar por Cognito; confirmar el de Cognito.
- P2: el plugin de WordPress se queda solo en la instalación actual (`backend/store.py`, `STORE`).

## NO VERIFICADO
Cuotas y costo de Cognito; tiempo del barrido con varios negocios.
