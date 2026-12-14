# Aceptación de H5 · evidencia en Android 390 px

Fecha: 14-dic-2026. Producción en `de34e26` (H1a, H1b, H2, H3, H3b y H4 desplegados). Complementa `acceptance-h1a.md` y `acceptance-h1b.md`.

## Cómo se probó

- **Dispositivo:** emulador Android (AVD `Pixel_9_Pro`, Android 36, Chrome), con la pantalla fijada a 1170 × 2532 px y 480 dpi para obtener 390 px CSS (`innerWidth` = 390; después se restauró el tamaño). Los toques y las lecturas del DOM se hicieron por el protocolo de depuración de Chrome; las capturas, con `screencap` del emulador.
- **Datos:** el HTML y JS reales de `public/` servidos por un servidor local con API **ficticia** (fuera del repo), rotulado «PRUEBA LOCAL · datos ficticios · sin pago real». No se tocó producción, ni Cognito, ni pagos. El QR es un tablero no escaneable.
- **Capturas:** locales en `capturas/` (ignorado, no se sube). Manifiesto: SHA-256 (12 primeros caracteres).

| Captura | SHA-256 |
|---|---|
| `h5-02-long-names.png` | `fa7027f5096f` |
| `h5-03-slow-8s.png` | `d48333f3905f` |
| `h5-04-creating.png` | `9fa18cb0e10d` |
| `h5-05-recovered.png` | `f61f07b22c61` |
| `h5-06-post-lost.png` | `b242c69ae047` |
| `h5-07-reporte-hora.png` | `9af5a303005b` |
| `h5-08-menu-fixed.png` | `defec7443156` |

## Matriz observada (secuencia antes / evento / después)

| ID / escenario | Esperado | Observado en el emulador |
|---|---|---|
| A09 · consulta lenta | A los 8 s el banner dice «La respuesta está tardando…» y no bloquea «Cobrar» | GET retenido 12 s: banner visible, «Cobrar» habilitado. Retirado el retraso, el banner se oculta solo en ≤ 16 s. |
| A09/C01 · POST vencido, cobro creado | Tras 35 s se reconsulta por `attempt`; se abre el cobro, se cierra la cuenta y no hay un segundo POST | Servidor creó el #101 y respondió a los 40 s: aviso «El cobro #101 sí se creó. Revisa su estado; no pidas otro pago.», QR abierto, cuenta vacía, **un solo** POST. |
| A09 · POST vencido, cobro perdido | Aviso de no repetir el pago; botones de vuelta; la cuenta se conserva | A los 38 s: aviso visible sobre los botones, sin quedar bajo la barra fija; «Cobrar $30.00 con CoDi» habilitado y la cuenta intacta. |
| A12/B04 · reporte | Hora de actualización tras una lectura correcta | «Actualizado a las 03:29 p.m.» al final del reporte. |
| 390 px · importes largos | Sin desbordamiento del documento; importe legible | `scrollWidth` = 390. Importe de $1,234,567.89 con separador de miles, legible. |

## Hallazgos

1. **Nombres largos en el catálogo (390 px): corregido en este cambio.** «Torta de chilaquiles con queso Oaxaca» se encimaba con el precio (`h5-06-post-lost.png`). Con `.menu button span { min-width:0; overflow-wrap:anywhere }` ya no hay encimado (`h5-08-menu-fixed.png`; ningún hijo rebasa el botón). La palabra larga se parte a media palabra porque el precio ocupa su columna: aceptable, sin pérdida de información.

Abiertos, sin corregir:
2. **Nombres largos en «En espera»:** el concepto queda en una sola línea con desplazamiento horizontal; el importe va primero y se lee, pero el concepto se corta (`h5-02-long-names.png`).
3. **Aviso de recuperación:** está en el DOM y visible, pero queda debajo del QR; en la primera pantalla solo se ve el cobro abierto (`h5-05-recovered.png`).

## Del plan de H5, no cubierto aquí

Cubierto solo por pruebas automáticas (`node --test`, `backend/tests`) y por `acceptance-h1a.md` / `acceptance-h1b.md`, no por el emulador: tres cobros iguales, pago e incidencia en cada pestaña, reloj en cero, QR roto recuperado, cruces financieros de H1a, venta abierta + guardar, edición durante PUT, PUT correcto + GET fallido. No se rehicieron con capturas.

## NO VERIFICADO

Acceso real con Cognito, tema WooCommerce, voz con micrófono, lectores de pantalla, dispositivo físico, pago bancario real de $0.01, y todo el comportamiento contra producción. El emulador acredita el render a 390 px de la página real con respuestas simuladas, no el servicio.
