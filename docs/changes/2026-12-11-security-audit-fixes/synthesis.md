# Síntesis · correcciones de la auditoría de seguridad

Manda `intent.md`; `review-claude.md` y `review-codex.md` son antecedentes de la fase 1 (hash `63bd7536…`). Los informes de la auditoría están fuera del repo, que es público; aquí solo hay el resultado esperado por hallazgo, sin pasos de explotación.

## Coincidencias
- Sin P0/P1. El núcleo de pagos no necesita rediseño.
- P2 compartidos: (a) la rotación de secretos del negocio principal necesita una salida única y una prueba; (b) las lecturas de `/api/day` y métricas necesitan una cota medible; (c) cada hallazgo necesita un resultado o una decisión escrita.

## Mapa hallazgo → resultado (numeración de la consolidación del 11-dic)
| # | Tema | Resultado |
|---|---|---|
| 1 | Plugin: `api_base` sin HTTPS al sincronizar | Se corrige: rechazo en `yacayo_call`; prueba en `plugin-test.php` |
| 2 | Plugin: clave y método de pago no revalidados en el bloqueo | Se corrige; prueba |
| 3 | Throttle único compartido | **Decide Diego** (cambia el techo de costo aceptado). Por defecto: documentar |
| 4 | Tabla sin PITR ni protección de borrado | Se corrige en `infra/stack.py`; prueba de plantilla; despliegue aparte |
| 5 | Secretos del negocio principal en caché sin vencimiento | Se corrige: mismo TTL de 5 min que los demás negocios; prueba con instancia caliente (HTTP y barrido) |
| 6 | Qué de `docs/` se publica | **Decide Diego** con la lista de archivos; el historial de git no se reescribe |
| 7 | Tres cobros vivos agotables desde la tienda | Se documenta como límite en `wordpress/README.md` |
| 8 | Reportes que leen toda la partición | Se corrige con caché corta y misma invalidación que métricas; sin truncar resultados |
| 9 | Negocio apagado fuera del barrido | Se documenta; decide Diego si se cambia |
| 10 | Validación (502 por 4xx), HSTS, Permissions-Policy, CSP `unsafe-inline` | Se corrigen validación y cabeceras; la CSP se documenta (scripts en línea de las páginas) |
- Separado a la auditoría de usabilidad: nada de esta lista.

## Desacuerdos con la decisión de quien pidió el cambio
- Ninguno material. «Todas las correcciones» se cumple como «corregir, documentar o decidir por escrito» cuando la corrección cambia costo o diseño.
