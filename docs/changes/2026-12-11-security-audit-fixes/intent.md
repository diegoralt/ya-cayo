# Correcciones de la auditoría de seguridad del 11-dic-2026

- **Pidió:** Diego · 2026-12-11 · chat con Claude Code
- **Por qué es mediano:** dinero (plugin y backend de cobro), producción (infra/CDK y despliegue) y seguridad.

## Lo que se pidió
> Si, avanza con la revisión (la auditoría profunda de seguridad y de usabilidad, por perfiles, con Codex)
> Avanza con todas las correcciones

Contexto: tras la auditoría por 4 perfiles (Claude y Codex a ciegas, refutación cruzada, solo lo reproducido), Claude propuso corregir los hallazgos 1, 2 y 10 sin riesgo, el 4 con aprobación de despliegue, y dejar el 3 y la decisión de publicación del 6 a Diego; Diego respondió «Avanza con todas las correcciones». Los informes están fuera del repo (público) y no se copian aquí.

## Qué cuenta como terminado
- El plugin de WooCommerce rechaza `api_base` sin `https://` al sincronizar y revalida la clave y el método de pago del pedido dentro del bloqueo.
- Entradas inválidas (enteros enormes, firma no ASCII, token o id demasiado largos) dan 4xx, no 502.
- Las respuestas llevan HSTS y Permissions-Policy.
- La tabla DynamoDB tiene recuperación a un punto en el tiempo y protección de borrado.
- Rotar un secreto en SSM surte efecto en el negocio principal sin reciclar la Lambda (o queda documentado por qué no).
- `/api/day` y `metrics` no leen toda la partición en cada llamada.
- Cada corrección tiene una prueba que falla sin ella; `node --test && sh scripts/py-test.sh` en verde.
- Lo que no se corrige queda decidido por Diego por escrito en el plan, sin detalles de explotación en el repo.

## Modelo de amenaza
- Atacante anónimo con la URL; usuario autenticado de otro negocio; pagador o tienda hostil; operador que rota secretos. P1 = «pagado» sin dinero real, cobro doble, datos de otro negocio, o pérdida de registros de pago. Disponibilidad y endurecimiento son P2.

## Fuera de alcance
- Reescribir el historial de git (correo en 243 commits).
- Cambiar la política de gasto o subir el techo de costo aceptado (≈ $104/mes) sin decisión de Diego.
- Despliegue: `cdk diff` y `cdk deploy` solo con aprobación aparte de Diego.
- Rediseño de lo que el servidor decide, y la auditoría de usabilidad (cambio aparte).
