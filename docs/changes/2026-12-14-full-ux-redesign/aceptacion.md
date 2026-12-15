# Aceptación · revisión profunda de UX (H6)

- **Código entregado:** `main` en `c89bbb1` (T5), desplegado en producción el 14-dic con humo en verde (`/health`, `/`, `/config` 200; `/api/orders` 401).
- **Evidencia:** las matrices por tanda (`matriz-T1.md` a `matriz-T5.md`) y `auditoria.md`. Esta matriz las consolida y no agrega pruebas nuevas.
- **Entorno de toda la evidencia:** emulador Pixel_9_Pro y fixture local. **NO VERIFICADO:** celular de Diego, Cognito real, voz con micrófono, lectores de pantalla, pago real.

## Versiones y reversa
| Tanda | Commit en `main` | Reversa (redesplegar) |
|---|---|---|
| Base | `1c17887` (etiqueta `baseline-1c17887`) | — |
| T1 · tokens, paleta pizarra | `d6478fb` | `1c17887` |
| T2 · Cobrar y «En espera» | `bc6a806` | `d6478fb` |
| T3 · Reportes y Productos | `753b22a` | `bc6a806` |
| T4 · pagador | `45f64c2` | `753b22a` |
| T5 · acceso, hoja de confirmación, textos | `c89bbb1` | `45f64c2` |
| T6 · OB-06, tres métodos con el mismo peso | `ce974f1` | `c89bbb1` |

## Matriz esperado / observado por ID
Estados: **Corregido** (con evidencia en la matriz citada), **Parcial**, **Aplazado** (con motivo), **Sin cambio** (nada que corregir) y **Sin evidencia** (no consta en ninguna matriz).

| ID | Esperado (auditoría) | Observado | Estado | Dónde |
|---|---|---|---|---|
| AU-01 | Tarjeta de producto sin partir palabras | Nombre completo, precio abajo; verificado en emulador | Corregido | T2 |
| AU-02 / OB-03 | Bandeja «Pagos e incidencias» compacta | Una fila con contador; se abre sola si algo requiere revisión | Corregido | T2 |
| AU-03 | Campo antes que el aviso de voz | Aviso después del menú | Corregido | T2 |
| AU-04 | Concepto largo de «En espera» sin desplazamiento | Una línea con elipsis y `title` completo | Corregido | T2 |
| AU-05 | Aviso de recuperación entre importe y QR | `#recoveredNotice` en el detalle; prueba de comportamiento | Corregido (recorrido manual pendiente) | T2 |
| AU-06 | 🔊 con significado evidente | Ya tenía `aria-label`; no se agregó etiqueta visible | Sin cambio | T2 |
| AU-07 | Reporte menos denso | Hora junto a «Hoy» y vacíos en un bloque. «3 tarjetas métricas» no se hizo: mover esos textos cambia el contexto de dinero | Parcial | T3 |
| AU-08 | Ayuda plegable y motivo del bloqueo cerca | «¿Cómo dictar?» plegada; motivo arriba de la sección. «Guardar» sin barra fija (tapaba campos con foco) | Corregido | T3 |
| AU-09 | Fila de producto vertical en ≤ 320 px | A 200 % ya no aparece el `input` de 23×48 ni el botón partido | Corregido | T3 |
| AU-10 | Bordes de estado y campos ≥ 3:1 | `design-tokens.test.js` cubre bordes de estado y `--ctl`. Los bordes de tarjeta no se midieron aparte | Parcial | T1 |
| AU-11 | Foco visible sobre la cabecera oscura | Anillo blanco en la cabecera (`public/cashier.html:138`, 16.92:1) | Corregido (por código; no hay medición en matriz) | T1 |
| AU-12 | Enlace de CoDi del pagador a tamaño de dedo | 46 px de alto, alcanzado con Tab y abierto con Enter | Corregido | T4 |
| AU-13 | `touch-action`, `translate="no"`, `width/height` del QR, «…» | Aplicados en ambas páginas | Corregido | T5 |
| AU-14 | Dejar `pesos()` | Sin cambio, como se propuso | Sin cambio | — |
| AU-15 / OB-07 | Hoja de confirmación propia en vez de `confirm()` | `<dialog>` con foco en «Cancelar», Esc, 44 px, sin recorte a 360/390/430 px y 200 %; revisa que el cobro siga «Esperando» antes de enviar | Corregido | T5 |
| AU-16 | Etiqueta de los botones «−» | Ya tenían `aria-label` | Sin cambio | T2 |
| OB-01 | Una sola acción principal en el acceso | «Entrar» principal; «Usar otra cuenta» secundaria y funcional; línea de contexto | Corregido (en fixture; Cognito real no verificado) | T5 |
| OB-02 | Pantalla alojada de Cognito más cercana al resto | Es infraestructura y exige aprobación de Diego | Aplazado | T5 |
| OB-04 | Una acción principal por pestaña | Se atendió pestaña por pestaña (AU-02, AU-03, AU-07, AU-08). No hay una pasada que la compruebe como conjunto | Parcial | T2, T3 |
| OB-05 | Textos sin jerga | Avisos de IA reescritos («Un servicio de IA (OpenRouter) recibe…»); el resto del microcopy no se revisó completo | Parcial | T5 |
| OB-06 | CoDi, efectivo y transferencia con el mismo peso visual | Los tres en un grupo de la barra fija, mismo estilo y tamaño (129×57 px en el emulador); teclado, render y recorrido conectado comprobados; revisión previa y de Codex sin hallazgos. Falta tu prueba en el celular | Corregido en T6 (PR #63; `matriz-T6.md`); en producción (humo en verde) | T6 |
| OB-08 | Paleta acorde a cualquier negocio | Paleta A «pizarra» elegida el 14-dic; `design-tokens.test.js` en verde | Corregido | T1 |
| OB-09 | Estados de carga y transiciones | No se hicieron | Aplazado | T5 |
| BL-xx | Backlog del 11-dic | Desglosado por ID debajo de esta tabla | Ver abajo | — |

### Backlog del 11-dic por ID
Fuente: sección B («después de la entrega o solo si sobra tiempo», prioridad MEDIO) de `docs/changes/2026-12-11-visual-design-review/synthesis.md`. Ninguna tanda del rediseño reevaluó estos IDs uno por uno; el estado dice solo lo que consta en las matrices. Todos esperan decisión de Diego.

| ID | Estado | Motivo y riesgo residual |
|---|---|---|
| A08 / B22 (estados de carga) | Aplazado | Es OB-09; no se hizo. Riesgo: transiciones secas, sin cambiar cuándo se habilita cada acción |
| A12 / B04 (hora del reporte) | Corregido | Hora de actualización en el reporte (H3b) y junto a «Hoy» (T3, AU-07) |
| A15, A16, A17 (foco), B17 / UX V07 (foco y nombre accesible) | Parcial | AU-11 y la pasada de teclado de T5 cubren el foco visible y la alcanzabilidad; no se comprobó cada ID ni los nombres accesibles con lector de pantalla |
| B02, B03, B08, B16, B18, B19, B20, A04, A05, A07, A21, A23, A24, UX V05, UX V09 / VIS V09, UX V10, VIS V08 | Sin reevaluar | Sin evidencia en las matrices T1–T5. Antes de cerrar H6, Diego decide: aplazar con el riesgo de la síntesis (MEDIO) o abrir una tanda pequeña |
| C07, C14, C15, C17, C18, C19 (tienda y 404 con página) | Sin reevaluar | WooCommerce y su tema no se verificaron (la síntesis del 11-dic los marca «no verificado»); riesgo solo si se muestra esa vía en el video |

## Verificaciones transversales
- **Pruebas:** `sh ~/.claude/bin/verify` en verde en cada tanda.
- **Render (`visual-check.mjs`):** 0 hallazgos a 390 px y a 200 % desde T4; T5 también midió la hoja abierta a 360/390/430 px. Se midieron objetivos táctiles, contraste y desbordes.
- **Teclado:** pasada completa en T5 (Tab y Enter/Espacio por CDP) en Cobrar, cobro abierto, Productos, Reportes, acceso y pagador. Hallazgo propio corregido: «Otro monto» quedaba bajo la barra fija al 200 %. Límites: Productos se contó por etiqueta (15 de 40 paradas únicas), y en el acceso forzado aparecen «tapados» falsos de tarjetas del fondo.
- **Recorrido de dinero:** caja → pagador → pago → bandeja, en fixture (`matriz-T4.md` fila 5): mismo titular y monto, estados pendiente y pagado. Vencido, tardío, duplicado, importe distinto y doble toque los cubren las pruebas existentes, no ese recorrido.
- **Despliegue:** `cdk diff --strict` de T5: solo el código de la Lambda `Router` y el diff de plantillas de Cognito. Diego aprobó el deploy con ese diff.

## Manifiesto de capturas
Locales, ignoradas por git (`.git/info/exclude`) y no subidas, como exige el repo público.
- **Antes (`capturas/antes/`):** 45 imágenes a 360/390/430 px sobre `1c17887`; lista con SHA en `capturas/antes/MANIFEST.txt`.
- **Recorrido conectado (`capturas/flow/`, en la raíz del repo; la escribe `test-support/connected-flow.mjs`):** cuatro imágenes locales (`1-caja-cobro.png`, `2-pagador-pendiente.png`, `3-pagador-pagado.png`, `4-caja-pagado.png`). Cada corrida del script las sobrescribe; la última fue sobre el candidato de T6 (PR #63), así que **no se ligan al SHA entregado** (`c89bbb1`) y no se fijan SHA aquí. Acreditan el recorrido caja → pagador pendiente → pagado → caja en el fixture (`matriz-T4.md` fila 5 y `matriz-T6.md` fila 6); no cubren la hoja de confirmación ni el acceso.
- **Pendiente:** capturas «después» del resto de superficies y estados (Cobrar con cuenta armada, Reportes, Productos, pagador en cada estado, hoja de confirmación, acceso). Requisito de H6 (`intent.md`: antes y después). **El procedimiento aún no existe:** `visual-check.mjs` solo imprime mediciones y `connected-flow.mjs` guarda únicamente las cuatro imágenes del recorrido. Falta un guion de captura por superficie y estado, con su manifiesto SHA; hasta entonces H6 sigue abierto en este punto. Se mantienen locales.

## Riesgo residual
- **Diff de Cognito recurrente:** `cdk diff` muestra en cada corrida las plantillas de correo del pool con «?» frente a acentos. El pool vivo no cambia (modificado por última vez el 11-dic) y CloudFormation conserva el «?». Diego lo aprobó en T2, T3, T4 y T5. Efecto posible: los correos de invitación o de código pueden llegar con «?» donde van acentos. No se ha enviado ninguno para comprobarlo. Si en una tanda futura el diff muestra otra cosa en Cognito, se detiene y se consulta.
- **Sin verificar:** celular de Diego (prueba manual de T1–T5 pendiente), Cognito real, voz con micrófono, VoiceOver/TalkBack, pago real de $0.01 desde el celular del pagador.
- **Aplazado y declarado:** OB-02, OB-09, AU-07 (tarjetas), prueba de titular en la caja con valores del servidor, actualizar la bandeja al resolver una incidencia, resto del microcopy.
- **Corrección de una matriz:** `matriz-T4.md` fecha «el 15-dic» la comprobación del pool de Cognito; se hizo el 14-dic.
- **Congelación:** sin despliegues después del 15-dic 18:00; último despliegue verificado antes de las 16:00.

## Aceptación de Diego
Pendiente: la resolución de los IDs del backlog sin reevaluar (H6 sigue abierto hasta entonces), su prueba manual en el celular (T1–T5) y su visto bueno sobre los estados «Parcial», «Aplazado» y «Sin evidencia» de arriba, y la tanda T6 (ya desplegada) y la T7 de dirección visual B (`../2026-12-14-visual-b-fintech/`).
