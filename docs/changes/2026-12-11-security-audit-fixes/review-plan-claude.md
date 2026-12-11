# Revisión fase 2 · candidate-plan.md
Implementó: Claude · Revisó: Claude (implementador, a ciegas) · Sonnet 5.5 · medium
Hash revisado: d82ede693284091c81a215195de4f0a66f564f82
esfuerzo: medium · P0/P1/P2: 0/2/2

## Veredicto
Viable; dos puntos concretos pueden romper el despliegue o la caja si no se comprueban primero.

## Bloqueantes
- P1 #3: en un HTTP API, `POST /webhook/{merchant}` y `POST /webhook` como rutas explícitas cambian el enrutado de `/webhook/<id>` con id fuera de `[a-z0-9]{1,12}` (hoy lo recibe `$default` y el router da 404; con la ruta explícita lo recibe igual). Verificar con la plantilla que el límite por ruta (`RouteSettings`) usa la clave exacta `POST /webhook` y que ambas rutas tienen su propio cubo; si no, el cambio no aísla nada. Prueba: `has_resource_properties` sobre `AWS::ApiGatewayV2::Stage` `RouteSettings`.
- P1 #5: reconstruir `_app` descarta `loaded` (contextos de otros negocios) y el `cached` de métricas; tras fallo de SSM debe conservar el anterior. Prueba obligatoria: SSM falla en el refresco → la petición sigue sirviéndose con el contexto viejo.

## Debería
- P2 #8: la caché de `/api/day` debe invalidarse también por cambio de día (corte a las 00:00 CDMX), no solo por TTL: 30 s alcanza, pero hay que decirlo.
- P2 Costo: README de infra tiene una tabla; recalcular el peor caso con la ruta nueva o declarar que no se recalcula.

## NO VERIFICADO
- Que `deletion_protection` y PITR no fuercen reemplazo de la tabla en `cdk diff` (solo se ve al ejecutar `cdk diff`, con aprobación).
