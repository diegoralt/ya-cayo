# Aplicar la dirección visual B (Fintech limpio) a caja, pagador, login y correos

- **Pidió:** Diego · 2026-12-14 · chat
- **Por qué es mediano:** producción (despliegue con `cdk`) y auth (estilo del login de Cognito y correos de acceso/recuperación). Toca la caja de dinero, aunque sin cambiar su lógica.

## Lo que se pidió
> Acotada con login/Cognito y correos los más respetable posible al look & feel seleccionado

(Respuesta a «¿qué alcance de la dirección B aplicamos antes de la entrega del 15-dic?», con «Acotada» = tokens índigo/Manrope, tarjeta héroe, tiles con icono y recibo del pagador. La dirección B está en la memoria `project-direccion-visual-b-fintech` y en el lienzo RkQqVUnpk2ndUhExz72sZQ.)

## Qué cuenta como terminado
- La caja (`cashier.html`) y la página del pagador (`pay.html`) usan los tokens de B (índigo `#4538D6`, Manrope), tarjeta héroe con el total, tiles iguales con icono para CoDi/efectivo/transferencia y recibo claro al pagar.
- El login de Cognito (managed login) se ve lo más cercano a B que permita su tema (colores, logo, fondo, botón, tipografía disponible); sin pantalla de login propia.
- Los correos de invitación y de código/recuperación llevan el look de B (HTML con la marca, mismo texto funcional) y siguen mostrando `{username}` y `{####}`.
- Ningún texto que describa dinero cambia de significado; ninguna lógica de pago, backend ni API cambia.
- `verification:` en verde, render (`visual-check`) y recorrido (`connected-flow`) sin regresiones, `cdk diff` revisado por Diego, deploy aprobado por Diego y humo en verde; último deploy verificado antes de las 16:00 del 15-dic.

## Modelo de amenaza
- Repo público, uso interno, sin usuarios externos. P1 = regresión que impida cobrar o ver el estado de pago, que rompa el login/recuperación de contraseña de la caja (quedarse fuera) o que filtre credenciales; un correo cuyo código `{####}`/`{username}` no se renderice. Estética fuera de B = P2.

## Fuera de alcance
- Login propio (opción 2): no. Cambios de pool, flujos, MFA o SES; backend/ y API de pey; capturas/ (no se suben); lenguaje de dinero.
- Pendientes de H6 se corrigen en el mismo PR de código, sin commit solo de estado.
- Despliegue sin aprobación directa de Diego.
