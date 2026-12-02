# Verificación de cierre · fase 2 · ronda 2 · bounty WordPress

Revisor: Codex · GPT-6 (identificador exacto no expuesto) · esfuerzo high.
Fecha: 2026-12-02 · America/Mexico_City.
Hash revisado: 1967d12dd0a7b5cecd106aa554403f61e363895f
esfuerzo: high · P0/P1/P2: 0/0/0

`git hash-object plan.md` coincide con la entrada recibida. HEAD consultado: `2c8e1cfd917e631b4781c16b2a0eba3c494aa012`. Otras entradas comprobadas: `organizers.md` (`b7fdab439172614e816aa4cab5e1114b93765473`), `review-codex.md` (`5c9c28daeb3435ab7f00378debeb788635d0808f`) y `verification-p1-codex.md` (`2e6622192d21ced0ec9e0e21519511882c8b9ef2`). Rutas relativas a la raíz; los documentos sin directorio abrevian `docs/changes/2026-12-01-wordpress-bounty/`.

Leídos: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` y `docs/agentes.md` completo desde la raíz; `docs/arranque.md`, `docs/contexto.md`, `intent.md` y las entradas anteriores; referencias globales `~/.claude/reference/ai-native-workflow.md` («Revisión cruzada» y «Modelo y esfuerzo») y `~/.claude/reference/untrusted-content.md`. Alcance: los tres puntos abiertos de `verification-p1-codex.md:26`, `verification-p1-codex.md:32` y `verification-p1-codex.md:34`, más la opinión solicitada. No se reabre la revisión general.

## Veredicto

**Los tres hallazgos quedan cerrados en el plan revisado; sin bloqueantes ni P2 abiertos dentro del alcance, con implementación y verificación AWS pendientes.**

## Bloqueantes

Ninguno en esta ronda. Cierre de los dos bloqueantes anteriores:

1. **Creación autenticada y contrato monetario WooCommerce: cerrado en el plan.** H3 exige HMAC desde el servidor de tienda, secreto en SSM, creación fuera del navegador, vinculación persistida tienda/pedido/intento/importe/moneda y comprobación de esa vinculación al sincronizar. Además, exige total autorizado en MXN, reutilización únicamente si no cambia el total, separación del centavo de prueba y consulta autenticada con recuperación idempotente (`plan.md:18`). Esto excluye el escenario anterior: suplantar una creación con total reducido y usar su estado `paid` para liquidar otro pedido. La aceptación contempla firmas faltantes/alteradas, replay y el pedido de $30 frente al cobro de $0.01. Al materializar esos contratos, deben ejercitarse también la sustitución de tienda/pedido/intento y el cambio del total vigente; son casos de la vinculación exigida, no una ampliación del alcance. La ausencia actual del plugin no se presenta como implementación verificada.

2. **Aislamiento con la misma key: cerrado en el plan.** AWS genera su identificador en el servidor, lo envía exclusivamente como `metadata.awsAttempt` y solo correlaciona por ese campo o por un QR propio (`plan.md:17`). Vercel busca por QR y, si no lo conoce, únicamente por `attempt`, directo o dentro de `externalMetadata` (`src/reconciliation.js:40`, `src/reconciliation.js:44`). Por ello, incluso si el valor de `awsAttempt` coincide con un intento Vercel todavía en creación, no alcanza la adopción de QR de `src/reconciliation.js:50`. H1 exige el webhook AWS sin efecto en Vercel y H2 el evento Vercel sin efecto en AWS (`plan.md:16`, `plan.md:17`). La separación concreta de campos resuelve el fallo anterior sin tocar `src/`; deben conservarse los QR propios y evitar copiar identidades entre almacenes.

   Comprobación adicional ejecutada en `/private/tmp/yc-closure-r2-yf1brpal`: `node --test isolation.test.js` → **9/9 aprobadas**. Se copiaron los módulos actuales `core.js` y `reconciliation.js`; se usaron firmas de prueba válidas y un doble de almacenamiento que rechaza operaciones inesperadas. Ocho casos combinan metadata directa/anidada, objeto/JSON y orden Vercel sin/con QR; aun con el mismo valor de intento, retornan 200 sin consultar pey ni intentar modificar órdenes o transacciones. El noveno es un control con `externalMetadata.attempt` que sí alcanza la adopción. «Sin efecto» significa sin efecto monetario: el manejador registra el evento recibido y lo deja sin procesar cuando no hay correlación (`src/reconciliation.js:34`, `src/reconciliation.js:45`). No acredita dos backends reales ni persistencia SQL.

## Debería (P2)

Ninguno abierto. **Polling programado con tope: cerrado en el plan.** H2 fija EventBridge Scheduler cada cinco minutos, máximo de órdenes por corrida, ventana hasta treinta minutos después de vencer y recuperación manual mediante «Reconciliar ahora» fuera de ella; exige una prueba que confirme sin lectura y respete el máximo (`plan.md:17`). Así queda identificado quién consulta cuando la página está cerrada y cómo recuperar después de la ventana. La limitación temporal del servicio actual consta en `src/reconciliation.js:7` y `src/reconciliation.js:67`; la acción manual actual llama directamente a la reconciliación sin ese filtro (`src/server.js:135`). El número concreto del tope, selección de pendientes, reintentos y prueba de recuperación manual deberán concretarse en la implementación; no se afirma disponibilidad ya demostrada ni confirmación automática tras una caída que abarque toda la ventana.

## Opinión sobre adelantar la autoridad

**Sí conviene considerar un corte único anticipado cuando AWS esté probado.** Que solo Diego use producción reduce mucho el costo de una pausa y permite evitar mantener dos autoridades activas. No elimina pagos reales, QR aún pagables, eventos en tránsito ni enlaces anteriores. La aclaración está registrada como decisión abierta en `plan.md:37`; no autoriza por sí sola cambiar el webhook ni sustituye la frontera vigente de `intent.md:24`, `plan.md:11` y `organizers.md:12`. Esta opinión no bloquea el plan actual.

La condición sería acordar con Diego y dejar por escrito un corte acotado con estas garantías:

- Núcleo AWS y firma del webhook probados, matriz monetaria/idempotencia/entrega cubierta, recuperación por polling y ensayo del flujo completo. El cambio de autoridad no sustituye las pruebas de H2/H4 (`plan.md:17`, `plan.md:19`; `review-codex.md:66`).
- Pausar creaciones y entregas en Vercel, dejar terminar llamadas en vuelo e inventariar/reconciliar cobros e intentos inciertos antes de abrir AWS. Si se conservan datos, trasladar identidades, pagos, entregas y deduplicación con comparación por registro; si solo hay datos de prueba prescindibles, Diego puede aprobar un arranque limpio tras resolver los cobros pendientes y definir el destino de enlaces/QR antiguos. No asumir que un QR vencido impide recibir otro pago (`review-codex.md:69`, `review-codex.md:97`; `src/core.js:88`).
- Cambiar rutas y webhook con aprobación explícita, mantener una sola autoridad habilitada y consultar pey para recuperar lo ocurrido durante la pausa. Probar también reenvíos y eventos de QR antiguos. El riesgo principal es confirmar el mismo pago en dos almacenes o perder su asociación al cerrar el anterior (`verification-p1-codex.md:32`; `plan.md:29`).
- Definir la vuelta antes de abrir escrituras AWS. Después de nuevos pagos o entregas, volver a Vercel exige reconciliar y trasladar el delta; restaurar solo URL/webhook dejaría una base desactualizada. Si ese retorno aún no está probado, mantener AWS pausado ante fallo hasta recuperar sus hechos, sin reactivar escrituras en la base anterior (`review-codex.md:99`).

Con ese corte se puede retirar la coexistencia prolongada y el esquema temporal de AWS solo por polling. Conservaría `awsAttempt`: cuesta poco y evita correlaciones accidentales durante ensayos, reenvíos o reversas. Si las pruebas o la cuenta no están listas, mantendría el aislamiento ya corregido; adelantar el calendario no reduce el riesgo transaccional. El plan vigente deja el cambio de autoridad para H6 (`plan.md:21`); adelantarlo requiere actualizar esa decisión, sin ejecutar producción desde esta revisión.

## NO VERIFICADO

- No existen todavía `backend/`, `infra/`, `wordpress/` ni `scripts/py-test.sh` en el árbol consultado. Autenticación efectiva del plugin, comparación con el pedido vigente, aislamiento AWS, Scheduler desplegado, tope efectivo y recuperación manual siguen pendientes de implementación y pruebas de H1–H3 (`plan.md:16`, `plan.md:17`, `plan.md:18`). Cierre de fase 2 significa suficiencia del plan, no autorización de despliegue.
- No se ejecutaron la suite completa `node --test`, Postgres, DynamoDB Local, CDK ni pruebas WooCommerce. `docker info` no pudo conectar con el daemon local. La comprobación de nueve casos usa almacenamiento simulado; no prueba SQL, concurrencia, IAM ni comportamiento real de pey. No se invocó `scripts/pg-test.sh`, que escribe `.pg-test.env` en la raíz (`scripts/pg-test.sh:52`).
- El plan exige nuevas pruebas Node/Python de aislamiento, firma y polling; su existencia y suficiencia deberán comprobarse cuando se implementen (`plan.md:16`, `plan.md:17`, `plan.md:18`). No se acreditan entrega real del webhook, plazos efectivos del Scheduler, capacidad para vaciar pendientes dentro de ventana ni facturación.
- Cuenta/beneficios AWS y respuesta oficial del reto siguen sin acreditarse aquí (`organizers.md:3`, `organizers.md:17`). No se consultaron servicios externos ni producción, no se leyeron secretos, no se hicieron pagos ni se movió el webhook. No se modificó otro archivo del repo.
