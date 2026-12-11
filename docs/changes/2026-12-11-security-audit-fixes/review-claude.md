# Revisión fase 1 · intent.md
Implementó: Claude · Revisó: Claude (implementador, a ciegas) · Sonnet 5.5 · medium
Hash revisado: 63bd75366a64629c662a71d2066054adee46df71
esfuerzo: medium · P0/P1/P2: 0/1/3

## Veredicto
Claro y verificable en su mayoría; falta decidir tres cosas antes de planear.

## Bloqueantes
- P1 «Todas» es ambiguo: el intent lista criterios para 1, 2, 4, 5, 8 y 10 pero no para el 3 (throttle compartido), el 6 (qué de `docs/` se publica), el 7 y el 9 (límites de diseño). Sin criterio, «terminado» no se puede comprobar. Arreglo: en el plan, cada uno queda como «se corrige con X», «se documenta» o «decide Diego», por escrito.

## Debería
- P2 El criterio de rotación de secretos admite dos salidas («surte efecto» o «documentado»); elegir una antes de implementar (el TTL de 5 min ya existe para negocios adicionales).
- P2 «No leen toda la partición» (`/api/day`, `metrics`): definir el límite aceptable (p. ej. caché de 30 s, que ya existe para metrics) para que sea comprobable.
- P2 Despliegue fuera de alcance, pero PITR y protección de borrado solo existen tras `cdk deploy`: el criterio debe decir que se verifica con `cdk diff` / plantilla sintetizada, no en producción.

## NO VERIFICADO
- Que PITR y `deletion_protection` no cambien el costo ni obliguen a reemplazar la tabla (revisar `cdk diff` antes de aprobar).
