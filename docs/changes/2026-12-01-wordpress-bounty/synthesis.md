# Síntesis fase 1 · bounty WordPress

Documentos: `intent.md` (manda, ajustado tras esta fase), `review-claude.md` y `review-codex.md` (antecedentes; el de Codex trae la matriz de garantías Postgres → DynamoDB y el calendario por etapas). `plan.md` no existe aún.

## Coincidencias
- ya-cayo sigue en Vercel/Postgres hasta el 2.º corte (sáb 12-dic 23:59 CDMX); AWS se prepara aislado, sin mover tráfico ni el webhook actual.
- Lo difícil no es portar ~700 líneas de JS a Python, sino reproducir en DynamoDB las garantías que hoy da Postgres (cuota de cobros vivos, bloqueo por orden, entrega única, reservas, PIN, presupuesto del agente).
- El «$0» no se puede prometer: depende de la cuenta (plan, edad, región, créditos). Secretos en SSM Parameter Store, no Secrets Manager; logs con retención corta; sin NAT, WAF ni dominio.
- Regla de corte: si AWS no alcanza la paridad el 6-dic, se recorta; si no está listo el 11-dic, se entrega ya-cayo actual y se declara que no se acreditó el bounty.
- El agente con IA es accesorio: en AWS primero «por reglas, sin IA».

## Desacuerdos y correcciones (se aceptan las de Codex)
| Tema | Mi informe | Codex | Decisión |
|---|---|---|---|
| Falta del enunciado | P0 | P1 | Mismo efecto: etapa 0 hasta el mediodía del 2-dic; sin respuesta, se pausa el compromiso con el bounty. |
| Modelo de amenaza del intent («sin adversario») | no lo vi | P1: el repo público tiene un consumidor anónimo con el código | **Se corrige el intent:** cliente anónimo, cabeceras/cuerpo manipulados, replay y carreras; IP confiable solo de `requestContext` de API Gateway. |
| «Costo $0» como criterio | alerta de Budgets ≤ $1 | P1: la alerta llega tarde; no demuestra costo cero | **Se corrige el intent:** estimación y uso observados dentro de los niveles gratuitos de la cuenta real, con qué hacer al agotarse. |
| «Mismas garantías» | lo listé | P1: no es criterio ejecutable | El plan convierte la matriz de Codex en pruebas de contrato Node/Python. |
| Reversa de datos | «no promover = rollback» | P1: AWS escribe una entrega y se revierte a Postgres viejo → pago invisible o doble entrega | Vercel/Postgres es la única autoridad antes del corte; AWS no toma órdenes del servicio actual. |
| Webhook | lo di como pendiente | **una key = un webhook** (`CLAUDE.md:41`): apuntar AWS al webhook rompe el actual | Solo con una segunda key del mismo titular (NO VERIFICADO). Sin ella, el ensayo real en AWS se bloquea y se prueba simulado; no hay despachador en estos días. |

## Decisión del dueño que cambia el alcance (pendiente de Diego/organizadores)
Mantener Vercel **no demuestra** por sí mismo «todo el proyecto en AWS». Si los organizadores exigen que la URL evaluada, el histórico y WordPress estén migrados antes del 12-dic, esta propuesta no lo cumple: se reduce el alcance o se renuncia al bounty (no se añade doble escritura apresurada).

## Mapa hueco → paso del plan → verificación
| Hueco | Paso del plan | Verificación |
|---|---|---|
| Enunciado, host WordPress, elegibilidad | Etapa 0 (preguntas a organizadores, las envía Diego) | Respuesta por escrito en la carpeta |
| Paridad de garantías | Etapa 2 | Suite de contrato Node/Python con los mismos fixtures; carreras sobre DynamoDB Local y luego AWS de pruebas |
| Amenazas del cliente anónimo | Etapas 2–3 | Pruebas de firma alterada, replay, IP/cabeceras, polling con tope |
| Costo | Etapas 1 y 4 | `cdk synth` con inventario de recursos; Billing revisado por Diego antes y después del ensayo |
| Reversa | Etapas 4–5 | Ensayo de rollback; AWS aislado hasta el corte |
| Comando de verificación | Etapa 1 | `node --test` no valida Python: se añaden pruebas Python/CDK y se actualiza el `verification:` del CLAUDE.md |
