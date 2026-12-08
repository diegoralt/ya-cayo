Implementó: claude · Revisó: codex · GPT-6/high
Fecha: 2026-12-07
Hash revisado: ebcc3d05de5d9a499e6ab74267fe6b06ce198823
esfuerzo: high · P0/P1/P2: 0/1/2

## Veredicto
Corregir el drenaje antes de aprobar; el hash coincide con la entrada.

## Bloqueantes

- P1 — **La caja no acredita el drenaje completo.** `candidate-plan.md:12` usa su lista como compuerta, pero Vercel devuelve solo las últimas 20 órdenes (`src/server.js:97`). Una orden pagada sin entregar anterior a esas 20 queda oculta → se autoriza el corte y después se pausa el único servidor que conserva esa orden (`candidate-plan.md:24`); AWS no reconoce sus eventos (`backend/reconciliation.py:92`). Arreglo: comprobar todas las órdenes y conciliaciones pendientes del origen mediante consulta completa, resolver los cobros afectados y registrar el resultado antes del DNS y de la pausa. Ensayar también una orden bloqueante fuera de las últimas 20.

## Debería

- P2 — **Definir qué pendiente bloquea.** El ensayo crea un cobro sin pagar y luego exige «ninguna orden pendiente» (`candidate-plan.md:11`, `candidate-plan.md:12`). Vencer no cambia su estado: `expired` se calcula manteniendo `status=pending` (`src/core.js:135`; `backend/core.py:354`). Arreglo: distinguir cobros vivos, conciliaciones fallidas y vencidos ya comprobados sin pago; ensayar que el bloqueo se libera con ese criterio.
- P2 — **Forzar la recarga tras corregir el secreto.** `candidate-plan.md:16` prescribe redesplegar, pero cambiar SSM no modifica la plantilla; repetir un deploy sin cambios no reinicia las instancias. Estas conservan el secreto en `_app` (`backend/router.py:278`, `backend/router.py:283`, `backend/router.py:301`). Arreglo: incluir una actualización efectiva de configuración o código que recicle las instancias y repetir la comprobación del webhook.

## NO VERIFICADO

Leídos: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, las tres entradas y las fuentes citadas. Revisión estática del plan; no ejecuté suites, corte, reversa, pago, DNS ni consultas a producción. No leí `.env*`. El identificador exacto del modelo no está expuesto en la sesión.
