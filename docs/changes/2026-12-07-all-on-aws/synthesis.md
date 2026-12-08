# Síntesis (fase 1)

Manda `plan.md`; `candidate-plan.md` es antecedente. Antecedentes: `intent.md`, `review-claude.md`, `review-codex.md`. Este cambio es el **H6** del bounty WordPress (`../2026-12-01-wordpress-bounty/plan.md`).

## Coincidencias
Codex (P1) y Claude (P1): un cobro emitido en un servidor no se confirma en el otro tras mover el dominio. Ningún informe discrepa de las decisiones de Diego; empezar en limpio se mantiene.

## La asimetría que ordena el corte
- **Vercel → AWS hay que drenar.** Vercel no tiene barrido: solo concilia cuando alguien consulta. AWS responde 200 sin efecto a un QR que no conoce (`backend/reconciliation.py`, `if not p or p.get("aws_attempt") != aws`).
- **AWS → Vercel está casi cubierto** mientras el stack siga arriba: el barrido confirma sin tráfico HTTP (`../2026-12-01-wordpress-bounty/ensayo.md`, orden 4), la caja de AWS sigue accesible en su URL de `execute-api`, y Vercel responde 200 sin efecto a eventos `awsAttempt` (prueba en `test/qr.test.js`).
- Regla igual en ambos sentidos: dejar de emitir en el origen y resolver lo pendiente antes de tocar el DNS.

## Hueco → paso → verificación
| Hueco | Paso del plan | Verificación |
|---|---|---|
| Cobros vivos al cortar (Codex, Claude) | Drenaje, compuerta del corte | Lista de la caja de origen; ensayo del bloqueo con un cobro sin pagar |
| «Confirmado» no prueba el webhook (`confirmed_at` no guarda el origen) | Pago real tras el corte | Item `EVENT#<webhook-id>` procesado en DynamoDB |
| Secreto del webhook nunca ejercitado en AWS | El mismo pago | El mismo item; un 401 no lo crea |
| Titular de relleno | Parámetro `HolderName` | Prueba del stack y página del pagador |
| Pruebas de AWS atadas a `src/` | Fixtures antes de borrar | `sh scripts/py-test.sh` |
| Borrado sin reversa | Dos PR; pausar, no eliminar | PR 2 solo tras el pago real |
