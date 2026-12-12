# Aceptación H1b

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, `intent.md`, `plan.md` y la síntesis de esta carpeta.

## Render a 390 × 844

Comprobado con el navegador de Orca y el HTML/JS reales del worktree, servidor HTTP local y respuestas ficticias. La página lleva el rótulo «PRUEBA LOCAL · datos ficticios · sin pago real». No consulta servicios bancarios ni Cognito. Las imágenes permanecen locales e ignoradas en `capturas/`:

| Captura | Resultado observado |
|---|---|
| `h1b-inbox.png` | Bandeja con folio, importe y aviso de revisar; tarjetas con folio/concepto e importes iguales. Ancho del documento y viewport: 390 px, sin desbordamiento del documento. |
| `h1b-confirmed-duplicate.png` | Confirmación del servidor e incidencia de duplicado visibles juntas; sin QR ni invitación a pagar otra vez. |
| `h1b-creation-error.png` | Error controlado visible completo sobre los botones de acción, sin quedar detrás de la barra; la cuenta se conserva. |
| `h1b-open-sale-catalog.png` | Guardar deshabilitado con cuenta abierta y motivo visible antes del botón. |

El servidor de captura se apaga y se cierra la pestaña propia después de comprobarlo. No hay PNG ni datos de credenciales en el PR.

## Límites

**NO VERIFICADO:** voz con micrófono real/ruido, lectores de pantalla y dispositivos físicos; pago bancario real; render en todos los navegadores. El DOM simulado no acredita esas pruebas. Las respuestas backend→DOM usan DynamoDB Local y el proveedor falso de las pruebas, no un banco. Los plazos y la clasificación de errores HTTP restantes pertenecen a H3; no se presentan como terminados aquí.

## Verificación automática

`sh ~/.claude/bin/verify`: correcto; 96 pruebas JavaScript, 162 de backend, 19 de infraestructura, PHP y síntesis CDK. `git diff --check`: correcto. `sh scripts/secrets-sweep.sh`: sin hallazgos en árbol e historial; ejecutado con el archivo local existente mediante enlace temporal exclusivo para el barrido automático autorizado, retirado al terminar. No se abrieron manualmente archivos de entorno ni se mostraron valores.
