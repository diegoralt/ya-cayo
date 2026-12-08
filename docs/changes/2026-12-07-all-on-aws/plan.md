# Plan: todo en AWS

- **Intent:** [intent.md](intent.md)
- **Aprobado:** 2026-12-07 por Diego («apruebo el plan con tus recomendaciones»)
- **Revisado por:** Codex (`review-plan-codex.md`, hash ebcc3d0) y Claude en sesión nueva (`verification-p1-claude.md`, hash 7890de4)
- **Presupuesto:** Codex ≤ 7 puntos semanales (si se agota, revisa Claude) · Claude ≤ 20M de peso, contados desde el intent

## PR 1 · el corte
1. `infra/stack.py`: `CfnParameter` `HolderName` (NoEcho) → variable `HOLDER_NAME`; `CfnParameter` `CertificateArn`; dominio propio regional de API Gateway `pey.drkingsia.com` mapeado al stage `$default`; salida con el destino del CNAME. La URL de `execute-api` sigue activa (plugin y reversa). Sin cambios de IAM ni de capacidad. Costo adicional: $0 (certificado ACM público y dominio propio de HTTP API).
2. Pruebas: `infra/tests/test_stack.py` (dominio, mapeo, titular como parámetro, ningún nombre ni ARN en el repo).
3. Textos: README, `docs/entrega/` e `infra/README.md` describen una sola instancia en `pey.drkingsia.com`, con IA, y el procedimiento del corte. Ficha de bounty: línea fechada que apunta aquí. Los textos se publican en el merge, justo antes del corte.

## Compuerta del corte (cada paso con aprobación de Diego)
1. Diego pide el certificado ACM en `us-east-1`, crea en Cloudflare el CNAME de validación (DNS only) y baja el TTL de `pey`.
2. `cdk diff` y `cdk deploy` con `HolderName` y `CertificateArn`. El dominio aún apunta a Vercel; se comprueba AWS por su URL.
3. **Regla de drenaje** ([drain.sql](drain.sql), consulta completa que Diego corre en Supabase): deben dar 0 `in_window` (cualquier orden cuyo QR esté vivo o vencido hace menos de 30 min), `paid_not_delivered` y `pending_reconciliation`. Una orden `pending` con la ventana ya cerrada no bloquea.
   - Vercel solo concilia al consultar: la caja de Vercel queda abierta hasta que `in_window` llegue a 0, para que cada cobro se consulte dentro de su ventana.
   - Si queda una pagada sin entregar, Diego la entrega. Si queda una conciliación pendiente, abre la caja; si su ventana ya cerró, la revisa contra el portal de pey y se anota el resultado antes de seguir.
   - **Ensayo:** antes del corte, la consulta se prueba en el Postgres local con más de 20 órdenes y una pagada sin entregar fuera de las últimas 20 (debe contarla); en Vercel, un cobro sin pagar la bloquea y a los 36 min la libera.
4. **Cierre de emisión y drenaje:** tras el ensayo, Diego corre en Supabase `REVOKE INSERT ON public.orders FROM ya_cayo_app;` (con el PIN público, cualquiera podría crear un cobro después de la consulta) y comprueba que crear un cobro en Vercel falla con **502** (un 409 por tener 3 cobros vivos no prueba el bloqueo). Tampoco crea cobros en AWS. Luego corre la consulta hasta 0/0/0 y se anota la salida en `corte.md`. La segunda consulta de `drain.sql` lista lo que bloquea y cómo resolverlo.
5. Diego cambia el CNAME de `pey` al destino de AWS (DNS only). No se toca el portal de pey: la URL `/webhook` es la misma.
6. `sh scripts/py-test.sh --smoke https://pey.drkingsia.com` y `sh scripts/secrets-sweep.sh https://pey.drkingsia.com`.
7. **Pago real de $0.01** desde la caja en el dominio. Criterio: orden pagada, una entrega, y el item `EVENT#<webhook-id>` de ese pago marcado como procesado en DynamoDB (solo lectura). Sin ese item, el webhook no está comprobado aunque la orden salga pagada.
   - Si pey recibe 401: Diego corrige `/yacayo/webhook-secret` y se reciclan las instancias con `aws lambda update-function-configuration --profile yacayo --function-name <función> --description "reload secrets <fecha>"` (un deploy sin cambios no las reinicia y conservan el secreto); luego se repite el pago. Polling y barrido confirman mientras tanto.

**Reversa:** dejar de crear cobros en AWS, esperar a que venzan y se entreguen, `GRANT INSERT ON public.orders TO ya_cayo_app;` y devolver el CNAME a Vercel. Un cobro de AWS que se pague después lo confirma el barrido.

**Ajuste en el corte (7-dic):** el certificado es `*.drkingsia.com`, no el de `pey` (lo bloqueaba el CAA de Vercel). Resultado de cada paso: [corte.md](corte.md).

## PR 2 · el retiro (solo tras el paso 7)
1. Congelar como fixtures las salidas de `src/catalog.js` y `src/agent.js` que usan `backend/tests/test_catalog.py` y `test_agent.py`.
2. Borrar `src/`, `api/`, `supabase/`, `vercel.json`, `.vercelignore`, `scripts/pg-test.sh`, `scripts/migrate-sqlite-to-pg.js`, `scripts/agent-live-*.js`, dependencias de `package.json` sin uso y solo las pruebas Node que importan `src/`. Se conservan las de `public/` (incluidas las de `cashier.html` que hoy están en archivos que se borran), voz, idioma, humo, barrido de secretos y `test/contracts/http.json`.
3. `CLAUDE.md`: el despliegue en dos pasos de Vercel pasa a `cdk diff` + `cdk deploy` con aprobación; fuera Supabase y `pg-test`. Mismo ajuste en `.claude/settings.json`, `AGENTS.md`, `REVIEW.md` y `docs/agentes.md` donde apliquen. `verification:` no cambia.
4. Se vuelve a correr `drain.sql` (0/0/0) y Diego pausa los proyectos de Vercel (y su integración con GitHub) y de Supabase. No se eliminan.

## Riesgos aceptados que se mantienen
Con el dominio público en AWS aplica el peor caso de cuerpos grandes (≈ $104/mes, `infra/README.md`), ya aceptado por Diego el 2026-12-05.

## Decidido al aprobar
- **PIN:** el de AWS se cambia y se entrega solo en el formulario; antes del paso 5 Diego actualiza `/yacayo/pin` y se reciclan las instancias (mismo comando del paso 7).
- **Reversa en vivo:** no se ensaya; sí el bloqueo del drenaje.
- **Cuota de Codex:** tope de 7 puntos; después revisa una sesión nueva de Claude.

## Hitos
- [x] H1 stack con dominio y titular, textos del corte · valida: `node --test && sh scripts/py-test.sh`
- [x] H2 revisión previa, PR 1 unido · valida: `sh scripts/secrets-sweep.sh` y revisión sin P0/P1
- [x] H3 corte hecho y webhook comprobado (manual: compuerta, pasos 1 a 7)
- [ ] H4 Node retirado, PR 2 unido · valida: `node --test && sh scripts/py-test.sh`
- [ ] H5 Vercel y Supabase pausados, textos finales (manual, antes del 15-dic)
