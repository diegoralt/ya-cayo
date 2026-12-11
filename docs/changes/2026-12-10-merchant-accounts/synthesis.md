# Síntesis

Manda `intent.md` (con el añadido del 10-dic) y después `candidate-plan.md` / `plan.md`. `review-claude.md` y `review-codex.md` son antecedentes (hash `3904d8f8`).

## Coincidencias
- No migrar la instalación actual: sigue con las mismas llaves, SSM, `/webhook`, `/api/store` y `/pay/<token>`; solo los negocios nuevos llevan prefijo.
- El negocio sale de la identidad verificada en el servidor; alta solo administrativa también en Cognito.
- Pey, secretos, webhook, barrido, cupos y presupuesto por negocio. WordPress queda en el actual.
- Corte: 13-dic 12:00; si falta evidencia se entrega `114e64f`.

## Añadido por Codex
Limpiar el estado de la caja al cambiar de sesión; actualizar README, instrucciones y `CLAUDE.md`; acceso del jurado sin alta.

## Desacuerdos con lo pedido
Ninguno.

## Hueco → paso → verificación
| Hueco | Hito | Verificación |
| --- | --- | --- |
| Llaves compartidas | H1 | pruebas de dos negocios y fixtures legadas |
| Identidad | H2 | sin `sub` asociado se deniega |
| Pey, webhook, pagador, barrido, cupos | H3 | firma, QR e intento cruzados |
| Estado de sesión | H4 | A → salir → B |
| Reversa y publicación | H5 | smoke y recorrido de Diego |
