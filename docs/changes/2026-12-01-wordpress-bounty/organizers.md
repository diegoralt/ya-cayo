# H0 · Respuestas (2026-12-02)

Fuente: Diego, por chat, con lo que ve en la plataforma del hackatón. **No hay confirmación escrita de los organizadores**; si llega y contradice algo, manda la de ellos.

> «Por lo que percibo de mi lado, el mismo proyecto puede ser considerado para los 100 lugares generales y para el bounty. La solución la establecemos nosotros atendiendo o integrando alguna o todas las soluciones que se solicitan. La entrega será siguiendo la del proyecto general que se menciona en la plataforma, busquemos reutilizar la misma API Key para esta migración»

> Cuenta de AWS: «Correcto, lo voy revisando» · Segunda key de pey: «Utilizaremos la misma de la solución actual» · Equipo: «Teníamos dr kings ia, lo podemos seguir respetando?»

## Decisiones que se derivan
- Mismo proyecto para el ranking general y el bounty; entrega única, la del proyecto general.
- El alcance de la pieza WordPress lo definimos nosotros: plugin mínimo de pasarela WooCommerce (supuesto del plan), sin enunciado oficial.
- **Una sola API key de pey para Vercel y AWS.** Como una key admite un solo webhook, hasta el cambio de autoridad el webhook sigue apuntando a Vercel y **AWS confirma pagos solo por polling** a `GET /transaction/...` (camino que ya existe: la reconciliación en lectura confirma pagos sin webhook). Los eventos de QR creados por AWS que lleguen a Vercel se responden 200 sin efecto (intento desconocido). El webhook se mueve a AWS solo en el cambio de autoridad, con aprobación de Diego.
- Ambos despliegues comparten los límites de la key en pey: AWS mantiene su propio tope de cobros vivos y no hace pruebas de estrés.
- Nombre del equipo: «dr kings ia» (no sugiere oficialidad de pey ni Banxico).

## Cuenta de AWS (2026-12-03, comprobado con `aws freetier get-account-plan-state`)
- Plan **PAID** (activo), 0 USD de créditos, sin presupuestos: la cuenta **sí puede cobrar**; solo aplican los límites siempre gratuitos.
- Región `us-east-1`; usuario IAM `diego-admin` con AdministratorAccess y MFA; perfil de CLI `yacayo` (`aws login`, sin llaves guardadas).
- El ID de cuenta no se registra en este repo público.

- Presupuestos activos (comprobado con `aws budgets`): `yacayo-zero-spend` (alerta real > 0.01 USD) y `yacayo-monthly-1usd` (real 50 %, pronóstico 100 %).
- No se piden créditos de AWS a los organizadores (decisión de Diego).

## Grupo de WhatsApp del hackatón (2026-12-03, 22:17; captura que compartió Diego)
Un participante preguntó si los bounties, «ya sea WordPress o Shopify», se deben desplegar en los servicios de AWS. Un organizador respondió «Sí», «en los que se marcan en los bounties».

Lectura (no confirmada por escrito):
- Hay bounties separados de WordPress y de Shopify: el bounty sí espera una integración con WordPress, no solo la migración a AWS. Esto refuerza la opción A (plugin WooCommerce) frente a no presentar ninguna pieza WordPress.
- Lo que se despliega en AWS es la solución, con los servicios que marca el bounty (CDK, Lambda + API Gateway en Python, DynamoDB). WordPress (PHP + MySQL) no corre en esos servicios, así que se entiende como el sitio del comercio que usa la integración. **Abierto:** si exigen además alojar el WordPress en AWS (Lightsail/EC2 cobran); preguntarlo en el grupo antes de construir.
