# Auditoría de UX y diseño (línea base `1c17887`)

Método: `web-design-guidelines` (copia fijada en `~/.claude/reference/`), `ui-mechanical-check`, lente de `emil-design-eng`, `test-support/visual-check.mjs` en el emulador Android (360, 390, 430 px y zoom 200 %), 45 capturas «antes» (`capturas/antes/`, locales, con `MANIFEST.txt`) y el backlog de la revisión del 11-dic. Datos ficticios con `test-support/visual-fixture.mjs`. **Aún no incluye las observaciones de Diego de sus pruebas manuales** (pendientes; entran como filas OB-xx).

## Resultado de las comprobaciones mecánicas
| Comprobación | Resultado |
|---|---|
| Guiones largos en texto visible | Ninguno |
| Contraste de texto (token sobre fondo, calculado) | Todos ≥ 4.5:1; el más justo, `--ok` sobre `--okbg`, 4.70:1 |
| Contraste de controles y bordes | Texto en botón de acento 4.84:1. **Bordes de tarjeta 1.25–1.54:1 y de estados 1.6:1** (bajo 3:1) |
| Foco | 5.99:1 sobre papel; **2.82:1 sobre la cabecera oscura** |
| Desbordes horizontales (360/390/430 px y 200 %) | Ninguno |
| Objetivos táctiles < 44 px | Solo el enlace en línea «sitio de CoDi» (195×16 a 390 px). Un `input` a 200 % mide 23×48 |
| Botones de una línea que se parten | «＋ Agregar producto» a 200 % |
| Guías web: `touch-action`, `translate="no"`, `width/height` en `<img>`, `…` en placeholders, saludo, `Intl.NumberFormat` | Faltan; ver hallazgos |

**Lectura:** el código ya cumple casi todo lo mecánico. El hueco no está en accesibilidad básica sino en **jerarquía, densidad y composición** de la caja. La marca, la tipografía y los textos de dinero funcionan; el pagador en sus 11 estados se lee bien (`390-pay-*.png`).

## Hallazgos
Severidad: **P1** puede ocultar o confundir un estado de dinero; **P2** usabilidad o consistencia; **P3** pulido. Tanda: T1 base, T2 Cobrar, T3 Reportes/Productos, T4 pagador, T5 acceso y textos.

| ID | Sev. | Dónde | Hallazgo y evidencia | Propuesta | Tanda |
|---|---|---|---|---|---|
| AU-01 | P2 | Caja · Cobrar | **Mosaico de productos:** nombre y precio comparten una celda estrecha; «Torta de chilaquiles…» se parte a media palabra («chilaqu/iles»), 6+ líneas, y la fila de acciones queda lejos (`390-caja-cuenta-armada.png`). | Tarjeta vertical: nombre arriba (hasta 2 líneas con elipsis y nombre completo accesible), precio abajo; 1 columna si el nombre es largo. | T2 |
| AU-02 | P2 | Caja · todas | **«Pagos e incidencias» ocupa el primer lugar en todas las pestañas** (Cobrar, Reportes, Productos) y empuja la tarea principal bajo el pliegue; un pago ya visto sigue ahí. | Colapsarla a una fila compacta con contador y expandir al tocar; que lo no visto destaque y lo visto se atenúe. | T2 |
| AU-03 | P2 | Caja · Cobrar | **El primer pliegue es texto, no acción:** aviso de privacidad de voz de 3 líneas antes del campo; el campo y «Agregar» van después. | Mover la explicación a una ayuda plegable («Cómo se usa la voz») y poner el campo y «Hablar» primero. | T2 |
| AU-04 | P2 | Caja · «En espera» | **Concepto largo cortado** con desplazamiento horizontal (H5, defecto abierto 2). | Tarjetas con importe, folio y concepto en 2 líneas con elipsis; mismo orden siempre. | T2 |
| AU-05 | P2 | Caja · Cobrar | **Aviso de recuperación queda bajo el QR** (H5, defecto abierto 3). | Ubicar el aviso entre el importe y el QR y moverle el foco/lector. | T2 |
| AU-06 | P2 | Caja · cabecera | «Salir» y el icono 🔊 son los únicos controles de la cabecera; 🔊 solo icono, su significado (voz de la caja) no es evidente. | Etiqueta visible o `aria-pressed` con texto («Voz activada»); confirmar `aria-label`. | T1/T2 |
| AU-07 | P2 | Caja · Reportes | Reporte correcto pero denso: tres líneas de texto antes de las barras, dos mensajes de vacío seguidos, la hora al final. | Hora junto al título «Hoy»; resumen en 3 tarjetas métricas; vacíos en un solo bloque. | T3 |
| AU-08 | P2 | Caja · Productos | Texto de ayuda de 5 líneas con detalle técnico («OpenRouter recibe lo dictado»); el aviso «Hay una cuenta abierta…» queda bajo el pliegue y lejos del botón Guardar. | Ayuda plegable; el motivo del bloqueo junto a «Guardar». | T3 |
| AU-09 | P2 | Caja · Productos | «＋ Agregar producto» se parte a 200 %; el campo de precio queda angosto (`input` 23×48). | Fila de producto en bloque vertical cuando el ancho es < 320 px CSS. | T3 |
| AU-10 | P2 | Base | **Bordes de tarjetas y de estados 1.25–1.6:1:** las tarjetas se distinguen por fondo, pero los bordes de estado no llegan a 3:1. | Subir `--line` y los bordes `e-*` a ≥ 3:1 o apoyarse en un icono/etiqueta; el texto del estado ya cumple. | T1 |
| AU-11 | P2 | Base | **Foco 2.82:1 sobre la cabecera oscura** (A18 del 11-dic, aún abierto). | Anillo blanco en la cabecera y `#0b5cd5` en fondos claros. | T1 |
| AU-12 | P3 | Pagador | El enlace en línea «sitio de CoDi (abre otra pestaña)» mide 16 px de alto. Es texto en línea (excepción de WCAG 2.5.8) pero es fácil de fallar con el dedo. | Padding vertical o mover el enlace a un botón secundario. | T4 |
| AU-13 | P3 | Ambas | `touch-action: manipulation` ausente; `translate="no"` en «Ya Cayó» y en el titular; `<img>` sin `width/height` (QR, foto del menú); placeholder sin «…». | Aplicar los cuatro. | T1/T5 |
| AU-14 | P3 | Ambas | `pesos()` formatea a mano con regex en lugar de `Intl.NumberFormat('es-MX')`. Funciona y está probado; el riesgo es de mantenimiento. | Dejarlo salvo que se toque; no cambia comportamiento. | — |
| AU-15 | P3 | Caja · Cobrar | `confirm()` nativo al registrar en efectivo/transferencia («El QR deja de valer»): bloquea el hilo y no es consistente con el resto. | Hoja de confirmación propia con foco gestionado. | T5 |
| AU-16 | P3 | Caja · botones «−» | `button` de 48×48 con un signo: sin nombre visible (revisar `aria-label`). | Verificar etiqueta por producto («Quitar un café»). | T2 |
| BL-xx | — | Backlog del 11-dic | B02, B03, B08, B16–B20, A15–A17, A21, A23, A24, UX V05, VIS V08 siguen abiertos; se reevalúan en cada tanda contra estas capturas. | — | T2–T5 |

## No es hallazgo
- Marca, rosa/tinta, ticket y sello «Ya cayó»: funcionan. Cualquier cambio a la identidad se decide en H2 con dos alternativas.
- Los estados de dinero del pagador (pagado, duplicado, tardío, importe distinto, vencido, mostrador): se leen bien y deben conservarse tal cual en significado.

## Límites de la evidencia
- Las capturas de página completa repiten la cabecera y la barra fijas en algunos cortes: es un artefacto de la captura, no un defecto.
- Emulador y fixture, no un dispositivo físico ni producción. Sin Cognito, voz, lectores de pantalla ni pago real.
- `emil-design-eng` se aplicó como lente de lectura (estados de botón, transición, retroalimentación); no hay una comprobación automática.
