# Varios negocios en el mismo sistema, cada uno con su acceso y su cuenta de pey

- **Pidió:** Diego · 2026-12-10 · chat
- **Por qué es mediano:** auth/permisos, datos, secretos, dinero, producción y más de medio día. Entrega: 15-dic 23:59.

## Lo que se pidió
> Debemos agregar una página de registro de usuario/negocio y el login debe cambiar para manejar la información que valide si el usuario/negocio ya tiene una cuenta.

> la idea es que el cliente tenga una forma de autenticación que diferencia sus datos de los demás usuarios del sistema

> Si, la opción 3 es lo que busco, debemos empezar a integrarlo

«Opción 3», tal como se le presentó: varios negocios, cada uno con su cuenta y API key de pey, con sus secretos guardados, sus datos separados y su propio webhook; confirmar antes con legal@pey.mx que entra en el §3.8.

Respuestas (mismo día, opciones elegidas):
- Cuándo: «Antes y en la entrega».
- Acceso: «Correo y contraseña» (con Amazon Cognito).
- Credenciales de pey: «El negocio las pega» (API key y secreto del webhook; se guardan cifradas).
- Registro: «Registro abierto».

## Qué cuenta como terminado (propuesto, falta el sí de Diego)
- Una persona crea una cuenta con correo y contraseña, verifica el correo y puede recuperar la contraseña.
- Captura una vez la API key y el secreto de su cuenta de pey y ve la URL de webhook que debe registrar. Nunca se le vuelven a mostrar.
- Su catálogo, ventas, corte y gasto de IA son suyos: ningún otro negocio los lee ni los cambia.
- Un cobro CoDi sale con su API key, a su cuenta, y solo su webhook o su consulta lo marcan pagado.
- La instalación actual (caja publicada y plugin de WordPress) sigue funcionando con sus datos.

## Modelo de amenaza
Registro abierto: cualquiera en internet puede crear una cuenta y ser hostil.
P1:
- Un negocio ve o cambia datos, cobros o credenciales de otro.
- Un cobro con la credencial de otro negocio, o marcado pagado sin confirmación suya.
- Una credencial en el repo, en logs o en una respuesta.
- Gasto de IA o AWS sin tope por altas o uso abusivo.
- Pérdida de datos o de cobros de la instalación actual al migrar.

## Condiciones abiertas
- **Términos de pey:** §5.4 y §3.3 piden autorización escrita a las plataformas que habilitan comercios ajenos. No está confirmado que este diseño (key propia de cada negocio) caiga en el §3.8. `CLAUDE.md` prohíbe hoy presentarlo como multi-comercio.
- **Vuelta atrás por fecha (propuesto):** si el 13-dic al mediodía no está en verde y probado, se entrega la versión publicada hoy (`114e64f`).

## Fuera de alcance
- Registrar CLABEs de otros negocios con la API key de Diego.
- Varios usuarios por negocio, roles y cobro de suscripción.

## Añadido el 10-dic (Diego), sobre los criterios
«Hagamos la funcionalidad para mostrar lo que soportamos aunque la creación de cuenta y tema de pey no se muestre, eso por ser tema de gestión podemos buscar como agregarlo en la presentación de que tenemos soporte y que nuestra cuenta ya esta integrada de ese modo»

Lectura de Claude, confirmada por Diego («Si», 10-dic), con el corte del 13-dic al mediodía; sustituye al «Registro abierto» y a «El negocio las pega» de arriba:
- Se construye de verdad: acceso con correo y contraseña, y datos, credenciales y webhook separados por negocio.
- La cuenta de Diego queda como el primer negocio, con sus datos actuales.
- El alta de un negocio y la carga de sus credenciales de pey son gestión interna: sin pantalla pública.
- En la presentación se dice que el sistema separa negocios y que el alta es gestionada; no que hay registro en línea.
- Con esto no se habilitan comercios ajenos: la consulta a pey deja de frenar la entrega y queda para antes del primer negocio externo.
