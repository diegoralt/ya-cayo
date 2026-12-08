# Informe del implementador, fase 1 (antes de leer el de Codex)

Implementó: claude · Revisó: codex · autor de este informe: claude-sonnet-5-5
Fecha: 2026-12-07 · Hash revisado: cc2e022e02a182754788a35c449f1049a18522f3

## Veredicto
Viable antes del 15-dic: el webhook ya existe en la Lambda; el riesgo está en el corte y en el borrado.

## Bloqueantes
- P1 Borrar `src/` rompe la verificación de AWS: `backend/tests/test_catalog.py:28` y `backend/tests/test_agent.py:42` ejecutan los originales JS. → Congelar sus salidas como fixtures antes de borrar.
- P1 El pagador mostraría «[titular por declarar]»: `backend/router.py` lee `HOLDER_NAME` y `infra/stack.py` no lo define. → Parámetro de despliegue o SSM, fuera del repo.
- P1 El secreto del webhook en SSM nunca se ha ejercitado en AWS (`ensayo.md`): si difiere del de Vercel, pey recibe 401. → Comprobar con pago real justo tras el corte; polling y barrido cubren mientras; reversa por DNS.
- P1 Un QR creado en Vercel y pagado tras el corte no se confirma en AWS (`backend/reconciliation.py`, correlación solo `awsAttempt`). → Cortar sin cobros vivos y esperar la ventana (6 + 30 min).
- P1 Retiro antes de tiempo deja sin reversa. → Dos PR: corte (dominio, titular, textos) y, ya comprobado, borrado.

## Debería
- P2 Si el dominio no cambia, la URL del webhook en pey (`/webhook`) tampoco: el DNS la mueve. No tocar el portal (una key, un webhook).
- P2 Certificado ACM validado a mano y su ARN como parámetro: un certificado creado por CDK deja el deploy esperando el DNS.
- P2 Un PIN público en AWS expone también el presupuesto de IA (US$0.10/día) y, con varias cajas abiertas, el throttling de 2 req/s y las 10 RCU. Decidir PIN y comprobar capacidad.
- P2 `node --test` también cubre `public/` y `scripts/secrets-sweep.sh`: conservar esas pruebas y actualizar la línea `verification:`.
- P2 Mover `test/contracts/http.json` solo si compensa; lo usa `backend/tests/`.

## NO VERIFICADO
- Que pey conserve el secreto del webhook sin cambios en el portal.
- Ajustes actuales de DNS en Cloudflare, Vercel y Supabase.
