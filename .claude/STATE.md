# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial de decisiones vive en `docs/changes/` y en git.

## Siguiente acción
1. Agente v2 (`docs/changes/2026-11-15-agente-v2/`): Diego eligió la opción A el 2026-12-01 (sin complemento; push, link de tarjeta e indicador por ticket quedan fuera del 2.º corte). Plan sobre Postgres aprobado en `plan.md`. H1, H2 y H3 hechos (código con `fetch` simulado; la IA real no se ha probado). **Siguiente: H4** (UI de la IA: rótulo según `source`, aviso de OpenRouter, token de versión; meta mar 8-dic), en la misma rama. H5 necesita la key, el modelo y el presupuesto de Diego. No poner las variables del agente en Producción antes de H4: la caja aún rotula fijo «por reglas, sin IA». Línea de corte: si H3 no está en verde el lun 7-dic, se entrega H1+H2 «por reglas, sin IA».
   - Pide a Diego: key de OpenRouter con límite de gasto, modelo, presupuesto de H5 y arrancar Docker (`node --test` falla sin él).
2. Flujo de despliegue en dos pasos: `DATABASE_URL` de Preview apuntando a una base distinta de la de Producción (H4); ajustar la skill `release-version` a `vercel promote`.
3. Rutina de mantenimiento de solo lectura (B.5): no adoptada; decidir con Diego si hace falta.

## Pendientes del 2.º corte (sáb 12-dic, 23:59 CDMX)
- Probar con pago real los casos tardío, duplicado y consulta fallida (hoy solo con pey simulado), con la CLABE de prueba.
- UI pendiente de la revisión de Codex (6/6/5): reordenar la caja (recientes antes del formulario), originalidad, foco del teclado al reconstruir la lista.
- Titular real a declarar; qué análisis de `docs/` se publica. Leer el Documento de Premios (bounties a más tardar el 30-nov; puede cambiar prioridades).

## Decisiones abiertas
- CLABE: la propia está verificada, pero producción sigue con la CLABE de prueba (Diego no tiene otra cuenta CoDi para probar).
- `statement_timeout` por rol en Supabase: no incluido, a decidir. Alternativa a re-evaluar: 6543 + `max_pipeline: 1` (producción usa el pooler de sesión 5432).
- Ping diario contra la pausa de Supabase gratuito: cron de Vercel vs GitHub Actions; verificar antes el criterio real de pausa.
- Pendiente de Diego: probar la caja en el navegador.
- Pendiente menor de Claude: copiar el informe de Codex de H1 a `docs/changes/.../revision-diff-codex.md`.
- Rotar el PIN después del 14-dic.
