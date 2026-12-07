# Agente de captura con IA en AWS, para iterarlo desde allá

- **Pidió:** Diego · 2026-12-07 · chat (sesión Claude Code)
- **Por qué es mediano:** despliegue en AWS, key de LLM en el servidor, gasto real y alimenta cobros CoDi.

## Lo que se pidió
> Que requerimos para migrar lo que tenemos a aws y empezar a iterar desde allá este punto del agente?

> Avancemos con la adopción de aws

Respuestas del 2026-12-07 a dos preguntas de alcance: «Primero el agente» (IA en AWS; webhook, dominio y datos siguen en Vercel; la migración completa va en un cambio posterior) y «Iniciamos ahora mismo» (antes del corte del 12-dic, aunque el plan del bounty tenía el stack congelado).

## Qué cuenta como terminado
- En el stage desplegado, `POST /api/agent` propone con IA (`source: 'ai'`, `mistralai/mistral-nemo`) y la caja lo rotula igual que en Vercel; `GET /api/catalog` informa que hay IA.
- Mismo contrato y mismas salvaguardas que `src/agent.js`: catálogo del servidor, validación estricta, una llamada a la vez, presupuesto reservado antes de salir a la red, plazo, sin reintentos, respaldo por reglas con su aviso.
- Sin key o sin configuración, AWS sigue respondiendo por reglas como hoy.
- La key de OpenRouter vive solo en SSM, creada por Diego; no entra al repo, a variables de la Lambda ni al navegador.
- `node --test && sh scripts/py-test.sh` en verde, con las garantías del agente probadas contra DynamoDB Local y OpenRouter simulado; una comprobación real acotada en el stage, con costo aprobado antes.
- Cada `cdk deploy` con aprobación de Diego; los textos dejan de decir que en AWS es por reglas solo cuando esté comprobado.

## Modelo de amenaza
- Repo y URL públicos; atacante realista: quien los vea. P1 = key en repo, logs o cliente; monto o precio tomado del LLM; el agente puede cambiar estado de pago o entrega; llamadas a la IA sin PIN o sin tope; romper la confirmación de pagos o el canal de WooCommerce ya desplegados; superar la capacidad o la capa gratuita de AWS sin decisión de Diego. Carga a escala y multi-comercio: P2.

## Fuera de alcance
- Webhook de pey, dominio `pey.drkingsia.com`, copia de datos y retiro de Vercel/Supabase.
- Cambiar el prompt, el modelo o el catálogo (iterar viene después de tener la paridad).
- Voz y UI.

## Añadido 2026-12-07 (respuesta de Diego a la pregunta de la key)
> La misma de Vercel, el trabajo que teníamos iniciado ya no ira y en su lugar haremos las pruebas con lo que te tendremos en aws

Topes aprobados: 50 µUSD por llamada y 100000 µUSD al día. Lectura del implementador, por confirmar: las pruebas con IA pasan a AWS y la entrega con IA en Vercel (PR #32, variables de Production) deja de hacerse; webhook, dominio y datos no se mueven en este cambio. El PR #32 no se cierra ni se toca sin su aprobación.
