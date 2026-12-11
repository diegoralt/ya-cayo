# Estado — ya-cayo

> Punto de retomada corto; se sobrescribe, no se acumula. El historial de decisiones vive en `docs/changes/` y en git.

## Siguiente acción
**Nuevo (Diego, 10-dic): varios negocios en el mismo sistema, antes y dentro de la entrega** (`docs/changes/2026-12-10-merchant-accounts/intent.md`, rama `feat/merchant-accounts`). Plan aprobado.
0. Antes de H3 (Diego, 10–11-dic): atender la revisión de Codex del PR #41; y mejorar la usabilidad del inicio de sesión (propuesta, falta su sí): página nueva de Cognito en español con los colores de la caja (`ManagedLoginVersion` nueva, plan ESSENTIALS, `lang=es` en `/oauth2/authorize`) y correos de invitación y recuperación en español.
1. Seguir `docs/changes/2026-12-10-merchant-accounts/plan.md` en el primer hito sin marcar (H3). Corte: 13-dic 12:00. Si no está probado, se entrega `114e64f`.
   - H3: `peers` en `router._load()` (hoy ningún negocio nuevo tiene handler: 403), webhook, enlace de pago y barrido por negocio.
   - Contrato de H2: `USER#<sub>` = `{merchant}` y `MERCHANT#<id>` = `{on: true}`, sin prefijo; el negocio actual (`""`) también necesita su `MERCHANT#` o recibe 403. Solo `https://pey.drkingsia.com/` inicia sesión (no la URL execute-api). Sesión de 12 h sin renovación.
   - H4 además: si Cognito vuelve con `?error=`, limpiar la URL y mostrar el aviso.
   - H4: botón «Salir»; borrar carrito y borradores al entrar, salir y expirar (hoy el carrito sobrevive en `sessionStorage`).
   - Antes de entregar (H5): README/instrucciones (aún dicen PIN) y un cobro real de $0.01 con la sesión iniciada (acceso, cambio y recuperación de contraseña ya probados por Diego).
2. Antes del primer negocio externo: consultar a legal@pey.mx.

Entrega (la caja actual sigue congelada, solo bloqueantes):
**En curso: cobro por voz con catálogo propio, antes del 15-dic** (`docs/changes/2026-12-08-voice-checkout/`). El código está escrito; H4 acepta el límite de la foto borrosa.
Diego (10-dic): avanzar con lo que hay; no se itera más sobre la voz.
1. H5 completo: la caja queda congelada (solo bloqueantes).
2. Video (13–14 dic), revisar textos de entrega y entregar.
3. Después: renombrar a inglés los identificadores restantes de la caja (#39), solo si sobra tiempo.
- Límites conocidos: la frase «guarda los cambios» puede pedir varios intentos (queda el botón); una foto borrosa puede proponer productos que no son (se revisan antes de guardar).
- Decidido por Diego (10-dic): el jurado puede ajustar el catálogo a su gusto.
- Vuelta atrás: desplegar `5cd3f30`, `1668d42` (sin guardar por voz) o `c41fc13`; nunca el `main` anterior a este cambio.
- Dirección de producto de Diego (no entra aquí): lo menos posible con el celular, como un ayudante.
- Antes de entregar, Diego revisa `descripcion.md` e `instrucciones.md` y pasa los cambios a los `*.local.md`. `/api/metrics` y `deliver` sin uso en la UI: limpiar solo si sobra tiempo.
En paralelo, Antes del 15-dic 23:59: Diego pega el PIN en `docs/entrega/*.local.md`, revisa el video y entrega en el Portal (pey.build).
0. **Bounty WordPress de pey** (`docs/changes/2026-12-01-wordpress-bounty/`; historial y decisiones en su `plan.md`). Mismo proyecto y misma key de pey; AWS aislado por `metadata.awsAttempt`, confirma por polling y barrido programado. Código en `backend/`, `infra/` y `wordpress/`; verificación `node --test && sh scripts/py-test.sh` (requiere Docker). **Siguiente:** H4 cerrado; el stack se congela (solo bloqueantes) y sigue H5/H6 según `plan.md`. Cada push necesita antes la revisión previa de Codex del commit (`~/.claude/skills/medium-change/pre-push-review.sh --change docs/changes/2026-12-01-wordpress-bounty --effort high`); cierra con `~/.claude/bin/pr-close <N>`. Si el pago devuelto por Santander (cuenta de prueba de Adrian, motivo desconocido) se repite, preguntar a Adrian o a pey. **Decisiones abiertas:** si el organizador exige alojar el WordPress en AWS (Lightsail $7/mes solo 9–14 dic; anotar en `organizers.md`); P2 fuera de los PR: plugin de tienda: conservar los intentos anteriores al renovar el QR (#20; requiere decisión de Diego, cambio mediano), pedidos de más de 3 h y de más de 20 en el cron (#21) y AWS: liberar el cupo si se pierde la respuesta de DynamoDB (#25). No se corrigen sin decisión de Diego. Riesgo de costo aceptado por Diego: cuerpos grandes a la HTTP API (≈ $104/mes en el peor caso, `infra/README.md`). Pendiente de probar: en el WordPress local, que el WP-Cron recupere un pedido autocancelado y pagado antes.
1. Agente v2 (`docs/changes/2026-11-15-agente-v2/`): Diego eligió la opción A el 2026-12-01 (sin complemento; push, link de tarjeta e indicador por ticket quedan fuera del 2.º corte). Plan sobre Postgres aprobado en `plan.md`. H1–H4 hechos (IA solo con `fetch` simulado; falta que Diego pruebe el dictado en su móvil). H7 (voz) hecho, falta que Diego pruebe con micrófono real en Chrome de escritorio. **H5 corrido** (`corrida-real.md`: compatible y sin tickets equivocados dados por completos, pero en ese corpus las reglas aciertan más). Diego decidió el 2026-12-07 entregar **con IA** (`mistralai/mistral-nemo`). H6 quedó cancelado el 2026-12-07.
2. Rutina de mantenimiento de solo lectura (B.5): no adoptada; decidir con Diego si hace falta.

## Pendientes del 2.º corte (mar 15-dic; ganadores el 19-dic)
- Probar con pago real los casos tardío, duplicado y consulta fallida (hoy solo con pey simulado), con la CLABE de prueba.
- UI pendiente de la revisión de Codex (6/6/5): reordenar la caja (recientes antes del formulario), originalidad, foco del teclado al reconstruir la lista.
- Titular real a declarar; qué análisis de `docs/` se publica. Leer el Documento de Premios (bounties a más tardar el 30-nov; puede cambiar prioridades).

## Decisiones abiertas
- CLABE: la propia está verificada, pero producción sigue con la CLABE de prueba (Diego no tiene otra cuenta CoDi para probar).
- Pendiente de Diego: probar la caja en el navegador.
- `.env.example` aún lista las variables de Node/Supabase (Claude no lee `.env*`): que Diego lo borre o autorice editarlo.
- `deploy: tag`: sin adoptar; hoy un tag no despliega nada (`cdk deploy` manual). Decidir si se automatiza como cambio mediano.
- Pendiente menor de Claude: copiar el informe de Codex de H1 (agente v2) a `docs/changes/2026-11-15-agente-v2/`.
- Rotar el PIN después del 19-dic.
