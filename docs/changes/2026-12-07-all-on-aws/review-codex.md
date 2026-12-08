# Revisión fase 1

Implementó: claude · Revisó: codex · GPT-6 / high  
Fecha: 2026-12-07  
Hash revisado: cc2e022e02a182754788a35c449f1049a18522f3  
esfuerzo: high · P0/P1/P2: 0/1/0

## Veredicto

Requiere precisar la conservación de cobros durante el cambio de servidor y su reversa antes de planificar.

## Bloqueantes

- P1 — **La transición y la reversa deben conservar la confirmación de cobros ya emitidos.** Se permite empezar sin datos de Supabase y retirarlo tras probar AWS, pero no se exige cerrar o conciliar los cobros anteriores (`intent.md:13`, `intent.md:19`, `intent.md:22`, `intent.md:32`). Escenario: se emite un QR en Vercel, cambia el dominio/webhook y el pagador paga dentro de su vigencia; AWS no encuentra ese QR ni reconoce su `metadata.attempt`, responde 200 y deja el pago sin confirmar en la caja nueva (`backend/reconciliation.py:87`, `backend/reconciliation.py:92`). La reversa tiene el problema simétrico con cobros emitidos en AWS: Vercel busca en Postgres y reconoce `attempt`, no `awsAttempt` (`src/reconciliation.js:40`, `src/reconciliation.js:44`, `src/reconciliation.js:46`). **Arreglo:** añadir como criterio de aceptación una transición y reversa que detengan nuevas emisiones en el origen, concilien y resuelvan sus cobros pendientes —incluidos pagos tardíos y entregas pendientes— y mantengan accesible el servidor y almacenamiento responsables hasta resolverlos. Ensayar ambos sentidos con un cobro anterior al cambio. No exige migrar el histórico ni contradice empezar en limpio.

## Debería

Sin hallazgos adicionales.

## NO VERIFICADO

- No se ejecutaron pruebas: se revisa el intent, sin implementación propuesta. El escenario se comprobó por lectura de las correlaciones de ambos servidores; no se reprodujo con un pago.
- Sin acceso a producción: DNS, configuración de pey, cobros pendientes, respaldos y consumo real de AWS no verificados.
- Hash comprobado con `git hash-object intent.md`: coincide con la entrada.
- Reglas consultadas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Contexto consultado: `docs/arranque.md`, pasajes pertinentes de `docs/contexto.md`, `README.md` e `infra/README.md`. No se leyeron `.env*`, informes de otros revisores ni sus planes.
