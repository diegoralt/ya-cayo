# Refutación de opciones de IA (2026-12-01)

Implementó: Claude · Revisó: Codex (codex exec, sandbox read-only) · entrada: borrador de opciones A–D (hash ed6eb05db77ba262476ebcc3fd27862abc255c17), fuera del repo
esfuerzo: medium · P0/P1/P2: 0/2/5

Entrada revisada: `opciones-ia.md`, hash `ed6eb05db77ba262476ebcc3fd27862abc255c17` (no se proporcionó hash para comparar). Leí las fuentes solicitadas, `AGENTS.md`, `REVIEW.md` y `docs/arranque.md`. Revisión estática; pagos reales y plazos de ejecución: **NO VERIFICADOS**. Sin modificaciones.

**1) Hallazgos — 0 P0, 2 P1, 5 P2**

- **P1 — B/C omiten cómo impedir dos cobros vivos por ticket.** Ante un QR pendiente, recomendar reemisión, push o tarjeta puede dejar ambos cobrables; la aprobación humana no evita el doble pago. No hay cancelación. Hace falta identidad estable del ticket, exclusión entre canales y tratamiento de pagos tardíos y duplicados antes de habilitar esas acciones. Evidencia: `CLAUDE.md:24`; `public/cashier.html:244`; `src/core.js:42`; `docs/changes/2026-11-24-value-proposition-review/value-proposition.md:34`.

- **P1 — «Cada venta termina en un cobro CoDi confirmado» promete un resultado incompatible con el alcance aprobado.** Un comprador sin CoDi puede pagar por otro medio o abandonar; generar QR tampoco significa cobrar. Sustituir por una promesa condicionada: cobros CoDi iniciados en Ya Cayó, confirmados por el servidor, con otros medios disponibles. Evidencia: `docs/changes/2026-11-24-value-proposition-review/value-proposition.md:6`, `:8`, `:22`, `:26`; `REVIEW.md:26`.

- **P2 — A no es de «riesgo bajo» por tener revisión previa.** Todavía hay que trasladar el catálogo al servidor: hoy el navegador calcula y trunca el monto a $50, y el servidor acepta concepto y monto enviados por el cliente. Además, el presupuesto y la concurrencia del LLM requieren adaptación a Postgres. Los cinco días son una estimación sin desglose de implementación, pruebas y revisión. Evidencia: `public/cashier.html:265`, `:284`; `src/server.js:93`; `docs/changes/2026-11-15-agente-v2/plan.md:14`, `:21`, `:37`.

- **P2 — B confunde una explicación nueva con conciliación nueva.** El servidor ya clasifica importes inválidos, pagos tardíos y duplicados; la UI ya explica el tardío. Lo costoso añadido es descubrir movimientos sin orden y correlacionarlos: el cliente actual solo consulta por QR. Separar una explicación acotada de la conciliación global cambia sustancialmente su viabilidad. Evidencia: `src/core.js:83`; `public/cashier.html:173`; `src/pey.js:47`; `docs/contexto.md:65`.

- **P2 — C requiere más que sumar endpoints.** Push devuelve `transactionId/codiId`, mientras el núcleo conserva `qr_id`, consulta por QR y descarta eventos distintos de `codi.qr.payment_received`. El link incorpora estados `processing/partial`. Los endpoints propuestos sí aparecen en el contexto; falta presupuestar adaptación del estado, correlación y confirmación. Evidencia: `docs/contexto.md:56`, `:62`; `src/core.js:104`; `src/reconciliation.js:39`. **Cinco o seis días para ambos canales carecen de sustento verificable.**

- **P2 — «Solo lectura» no resuelve seguridad ni gasto del LLM.** B puede exponer movimientos de toda la API key; B/D no delimitan qué datos salen al proveedor, cuánto pueden consumir ni cómo aíslan texto no confiable. El plan A permite únicamente captura y catálogo, excluyendo pagos y secretos, y exige reservas persistentes de presupuesto. B/D necesitan su propio contrato de datos. Evidencia: `docs/contexto.md:65`; `docs/agentes.md:15`, `:16`; `docs/changes/2026-11-15-agente-v2/plan.md:14`, `:18`.

- **P2 — D y su ventaja RICE omiten trabajo de datos.** Las métricas actuales son acumuladas, sin filtro diario, y la lista devuelve veinte órdenes; no bastan para responder «hoy» ni contabilizar devoluciones. Además, tickets/día no es alcance comparable para captura, excepciones y corte. Definir agregaciones deterministas, fecha CDMX y cobertura antes de asignarle dos días/confianza 0.8. Evidencia: `src/core.js:184`; `src/server.js:85`; `docs/changes/2026-11-24-value-proposition-review/value-proposition.md:47`.

**2) Opciones faltantes**

- **B acotada: bandeja de excepciones verificables.** El servidor determina el caso y muestra importe, estado y última consulta; la IA explica y propone el siguiente paso, sin ejecutar dinero. Aprovecha las clasificaciones existentes.
- **C acotada: asistencia al pagador con push como único canal nuevo.** Guía breve, teléfono fuera del LLM y activación condicionada a prueba real y exclusión entre canales. Ataca la barrera del mismo celular.
- **Control de adopción por ticket.** Registrar ofrecimiento, elección, pago y abandono; la IA resume obstáculos observados sin inventar causalidad. Ya está identificado como pendiente: `value-proposition.md:36`.

**3) Orden recomendado**

1. **A acotada:** mejor base para incorporar IA real con límites ya definidos; actualizar primero el plan.
2. **B acotada:** aporta control aprovechando estados existentes, sin conciliación global.
3. **C solo push:** mejora directamente el pago CoDi, condicionada a validación temprana.
4. **D:** complemento posterior a disponer de agregaciones fiables.

**4) Veredicto:** reformular antes de elegir: A sigue siendo defendible, pero «riesgo bajo», los plazos y la promesa universal de cobro no están sustentados.