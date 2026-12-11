# Revisión fase 2 · cuentas por negocio

Revisor: Codex (GPT-6 · esfuerzo high)
Fecha: 2026-12-10 (America/Mexico_City)
Hash revisado: 72930de6e4f1b91e07f1ec883a4d2a0ccbbc8e94
esfuerzo: high · P0/P1/P2: 0/0/2

## Veredicto

**Aprobado para implementar, con dos observaciones P2.** El hash calculado con `git hash-object candidate-plan.md` coincide con la entrada.

El criterio aplicado es el modelo de amenaza de `intent.md:28` con el alcance confirmado en `intent.md:48`: alta interna, separación real y ningún comercio externo habilitado. El plan aborda identidad verificada, prefijos también en transacciones, contexto y secretos por negocio, límites de IA y limpieza de sesión (`candidate-plan.md:4`, `candidate-plan.md:6`, `candidate-plan.md:7`, `candidate-plan.md:10`). Conservar las claves legadas y las rutas de WordPress evita exigir una migración antes del corte (`candidate-plan.md:4`; `backend/store.py:113`). No encuentro una decisión que obligue a perder datos o dinero o haga inviable ese alcance.

La aprobación del diseño no acredita H1–H5. Sigue vigente el corte del **13-dic a las 12:00 CDMX**: sin evidencia completa se entrega `114e64f`, como establece `synthesis.md:9`; la reversa prevista está en `candidate-plan.md:22`.

Leídos y aplicados: `AGENTS.md:3`, `CLAUDE.md:4`, `REVIEW.md:5`, `docs/agentes.md:5`, `docs/arranque.md:3`, `docs/contexto.md:116` y las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md:27` y `~/.claude/reference/ai-native-workflow.md:60`. Las referencias a las tres entradas son relativas a esta carpeta; las demás del proyecto, a la raíz.

## Bloqueantes (P0/P1: escenario que falla → arreglo)

Ninguno identificado en esta revisión del plan.

## Debería (P2)

- P2 — **Incluir el retorno de Cognito y la recuperación en la comprobación de navegador.** El plan elige cliente público y código con PKCE (`candidate-plan.md:6`), pero la CSP actual solo permite conexiones al propio origen (`backend/router.py:36`). Si la caja canjea el código directamente contra Cognito, el navegador bloqueará ese `fetch` aunque el autorizador y sus pruebas pasen. Precisar el canje: permitir únicamente el origen de Cognito necesario en `connect-src`, o resolverlo desde el servidor. Añadir a H4/H5 el recorrido con las cabeceras reales: primer acceso del usuario creado administrativamente, retorno a caja y recuperación por correo; esta última necesita un destino verificado. H4/H5 hoy solo nombran entrada/salida y recorrido móvil (`candidate-plan.md:28`). Son detalles que caben en los archivos y el trabajo de autenticación ya previstos, no un cambio de arquitectura. Fuentes: [endpoint de tokens de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/token-endpoint.html), [creación administrativa](https://docs.aws.amazon.com/cognito/latest/developerguide/how-to-create-user-accounts.html) y [recuperación de contraseña](https://docs.aws.amazon.com/cognito/latest/developerguide/managing-users-passwords.html).

- P2 — **Ampliar la comprobación de capacidad a varios negocios simultáneos.** El tope previsto es de cinco negocios (`candidate-plan.md:9`), pero el stage comparte un límite de 2 solicitudes/s (`infra/stack.py:32`) y la prueba actual calcula una sola caja y tres pagadores (`backend/tests/test_capacity.py:81`, `backend/tests/test_capacity.py:164`). Recalculé los intervalos del código: dos cajas con tres pagadores cada una generan **3.5 solicitudes/s**, sin contar WordPress, acciones ni webhooks. Habrá respuestas 429 sostenidas; el aislamiento de claves no evita esa competencia. Añadir un escenario de dos negocios concurrentes y fijar la carga admitida antes de H5, ajustando polling o capacidad con su cota de costo. No lo elevo a bloqueo: no se han comprometido cinco negocios en carga real para esta entrega ni se ha demostrado pérdida de un pago.

## NO VERIFICADO

- Implementación de los prefijos, asociación de identidades, excepciones públicas, cachés, aislamiento de secretos, presupuesto compartido del barrido y descarte de respuestas entre sesiones: son decisiones del candidato, todavía sin implementación revisada aquí (`candidate-plan.md:5`).
- No ejecuté `node --test && sh scripts/py-test.sh`: esta revisión evalúa el plan; una corrida del código actual no probaría el cambio. Sí comprobé estáticamente las operaciones de `Db`, las rutas legadas, el smoke y los cálculos de frecuencia citados (`backend/core.py:60`, `backend/router.py:165`, `scripts/py-test.sh:8`).
- Configuración desplegada de Cognito/API Gateway, parámetros SSM, contenido de la tabla actual, pago real con webhook, recorrido móvil y reversa. Verifiqué que el commit completo de respaldo existe: `114e64f08e76a7d794a649bcce25441d86181eec`; no lo desplegué ni ensayé la reversa (`candidate-plan.md:22`, `candidate-plan.md:29`).
- Autorización de pey para habilitar negocios externos; queda expresamente fuera de la entrega acordada (`intent.md:53`). No accedí a producción ni leí `.env*` o `*.local.md`.
