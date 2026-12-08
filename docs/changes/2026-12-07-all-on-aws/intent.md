# Todo en AWS: webhook, dominio y retiro de Vercel y Supabase

- **Pidió:** Diego · 2026-12-07 · chat (sesión Claude Code)
- **Por qué es mediano:** producción, dominio, webhook de pagos, datos y borrado de la versión en Node.

## Lo que se pidió
> también hagamos el ajuste para dejarlo todo en aws, en esta nueva entrega se hará el registro del proyecto de nuevo

Antes había preguntado: «Podemos empezar a limpiar las herramientas que no ocupamos tiendo la integración con aws?»

Respuestas del 2026-12-07 a cuatro preguntas de alcance:
- Dirección: «pey.drkingsia.com a AWS».
- Datos de Supabase: «Empezar en limpio».
- Vercel, Supabase y su código Node, una vez comprobado AWS: «Apagar y borrar código».
- Revisor: «Codex».

## Qué cuenta como terminado
- `https://pey.drkingsia.com` sirve la caja, el pagador y `/health` desde AWS, con el agente con IA.
- El webhook de pey llega a AWS: un pago real de $0.01 se confirma por webhook firmado, con una sola entrega, y el polling y el barrido siguen como respaldo.
- La página del pagador muestra el titular que cobra, no un texto de relleno; el nombre no queda en el repo.
- Hay una reversa escrita y ensayada hasta donde sea posible sin pagos de terceros: volver a Vercel mientras no se haya borrado.
- Vercel y Supabase quedan pausados y el servidor Node sale del repo, solo después de lo anterior. Las páginas de `public/` y sus pruebas siguen cubiertas por la verificación.
- README, textos de entrega, `CLAUDE.md` y comando de verificación describen solo lo que existe.
- Listo antes del 2.º corte (15-dic-2026).

## Modelo de amenaza
- Repo y URL públicos; atacante realista: quien los vea. Titular único, uso interno.
- P1 = un pago real que no se confirma o se entrega dos veces; webhook sin verificar la firma; secreto o dato personal (titular, CLABE) en el repo o en logs; romper el canal de WooCommerce; borrar algo sin copia ni reversa; superar la capa gratuita de AWS sin decisión de Diego.
- Carga a escala y multi-comercio: P2.

## Fuera de alcance
- Migrar órdenes, transacciones o métricas de Supabase.
- Cambiar el prompt, el modelo, el catálogo o la UI.
- Alojar WordPress en AWS y los P2 abiertos del plugin (#20, #21, #25).
- Cambiar de CLABE o de modo de cobro (sigue la de prueba y $0.01).
