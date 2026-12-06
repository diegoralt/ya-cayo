# Ir por el bounty de WordPress de pey con el mismo proyecto, migrando por etapas a AWS

- **Pidió:** Diego · 2026-12-01 · chat
- **Por qué es mediano:** producción (despliegue), BD (Postgres → DynamoDB) y más de medio día; toca dinero (cobros y confirmación de pago).

## Lo que se pidió
> «Quiero avanzar con los ajustes para ir por el bounty de wordpress, debemos realizar un análisis con visión de Arquitecto de IA que nos apoye a revisar en definir los cambios de la solución, también apoyate de Codex para la revisión. Verifica si tenemos algo en aitmpl para utilizar en la revisión»

> «Que podemos migrar que no implique algún costo para la solución?»

> «No, vallamos con el mismo proyecto manejando una etapa de migración» (respuesta a la propuesta de un proyecto aparte; reconstruido de la respuesta en el chat)

## Lo que se sabe del bounty (fuente: pey.build/prizes, leída 2026-12-01)
- WordPress Bounty: $60,000 MXN + 12 meses del plan MAX; un solo ganador; puede quedar desierto «si ningún proyecto cumple los estándares» (no definidos en la página).
- Para ser elegible: todo el proyecto desplegado con **AWS CDK**; APIs en **Lambda + API Gateway con funciones en Python**; **DynamoDB** si guarda datos.
- Entregas cierran el 12-dic-2026; resultados el 14-dic.
- **NO VERIFICADO:** el enunciado del reto, los criterios de evaluación y si un proyecto puede competir a la vez en el bounty y en los 100 lugares generales. Diego no los encontró en su panel. No están en `pey.build/prizes`, `/signup` ni `docs.pey.mx`.

## Qué cuenta como terminado
- El proyecto se despliega entero con `cdk deploy` desde el repo (infraestructura como código, sin pasos manuales salvo la cuenta de AWS y los secretos).
- Las rutas de API (`/api/*`, `/webhook`, `/health`) corren en Lambda (Python) detrás de API Gateway.
- Los datos viven en DynamoDB; el servidor sigue decidiendo el pago (webhook firmado + polling de respaldo, idempotencia por `webhook-id`/`transactionId`) con las mismas garantías de las pruebas actuales.
- Costo en AWS: estimación por recurso y uso observado dentro de los niveles gratuitos de la cuenta real de Diego (plan, región, créditos), con alerta de AWS Budgets y qué hacer al agotarse; no se promete «$0» (ajustado tras la revisión de fase 1).
- Hasta el 12-dic, Vercel/Postgres es la única autoridad del servicio actual: AWS es un despliegue aislado que no recibe órdenes, entregas ni el webhook de la key actual (ajustado tras la revisión de fase 1).
- Lo que el reto de WordPress pida específicamente (por definir cuando Diego consiga el enunciado): se agrega aquí como criterio cuando exista.

## Modelo de amenaza
- Repo público: un cliente anónimo conoce el código y puede manipular cabeceras y cuerpo, repetir peticiones (replay), provocar carreras y generar lecturas/invocaciones facturables; además, errores propios y fuga de credenciales (ajustado tras la revisión de fase 1).
- **P1:** marcar un cobro como pagado sin webhook firmado verificado ni consulta a pey; duplicar una entrega; credenciales (key de pey, secreto del webhook, key de LLM) en el repo o en código cliente; un costo no previsto en AWS; que el cambio deje sin servicio a ya-cayo antes del 2.º corte.
- Lo demás (estilo, rendimiento fino, UI) es P2.

## Fuera de alcance
- Un proyecto aparte (se descartó: se migra el mismo).
- Tocar Producción (Vercel, Supabase, AWS real) sin aprobación de Diego; crear la cuenta de AWS o meter tarjeta (lo hace Diego).
- Presentar el proyecto como «plataforma multi-comercio» o usar una key común para terceros (§5.4 de los términos de pey).
