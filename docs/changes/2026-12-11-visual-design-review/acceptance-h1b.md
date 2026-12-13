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

`sh ~/.claude/bin/verify`: correcto; 101 pruebas JavaScript, 164 de backend, 19 de infraestructura, PHP y síntesis CDK. `git diff --check`: correcto. `sh scripts/secrets-sweep.sh`: sin hallazgos en árbol e historial; ejecutado con el archivo local existente mediante enlace temporal exclusivo para el barrido automático autorizado, retirado al terminar. No se abrieron manualmente archivos de entorno ni se mostraron valores.

## Regresiones de la primera revisión

Se aceptaron el P1 y ambos P2 de `review-h1b-round1-codex.md`. La regresión concurrente usa respuestas reales del handler: GET demorado anterior → consulta bancaria fallida → llegada del GET anterior → consulta posterior válida. El QR y el registro en caja permanecen ocultos hasta esa recuperación. El contador local ordena observaciones; no inventa estados financieros ni sustituye las versiones del servidor.

Los otros dos casos comprueban la carga del mismo PNG y una lectura de catálogo antigua que llega después del guardado. Se ejecutaron las tres regresiones retirando temporalmente su arreglo, una a una; las tres detectaron el fallo. El archivo se restauró antes de la verificación completa.

La recuperación se comprobó también en el navegador de Orca: tras simular un error en una imagen válida ficticia, GET devuelve los mismos bytes y el evento `load` recupera la imagen (`naturalWidth:120`). Con PNG inválido repetido, queda oculta (`naturalWidth:0`) y permanecen el aviso y el botón habilitado. Son imágenes no escaneables, rotuladas como prueba local; no acreditan un QR bancario real.

## Segunda revisión

Se aceptaron los hallazgos de `review-h1b-round2-codex.md`. Se comprueban ambas intercalaciones entre listado y acción con respuestas reales del handler, el 409 que contiene un cobro pagado y la protección frente a un éxito antiguo tras una incertidumbre más reciente. El repintado se exige antes de liberar la consulta posterior, sin llamar al render desde la prueba. La navegación durante el GET y durante una carga de imagen tienen regresiones separadas. Cinco mutaciones retiraron cada arreglo y fueron detectadas, antes de restaurar el archivo y ejecutar la verificación completa.

La navegación durante el GET demorado y durante la carga de la misma imagen se comprobó además en Orca a 390 px, con el HTML/JS reales y respuestas ficticias locales: al volver al folio original se recupera una imagen decodificada (`naturalWidth:120`), sin aviso ni botón bloqueado. La imagen no es escaneable ni acredita un pago. Se cerraron servidor y pestaña propios.
