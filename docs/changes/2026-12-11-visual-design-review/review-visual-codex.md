Revisó: codex · hash de entrada: 49e037993828113e41fb0d78fb4c300b64f50e03

## Diagnóstico
La identidad rosa/tinta y el ticket funcionan; no hace falta cambiar de marca ni de fuentes.
H1–H6 ya resolvieron pestañas, total destacado, barra de voz, transcripción y separación de totales confirmados.
Persisten problemas de identificación de cobros, lectura del beneficiario y recuperación visual ante fallas.
Priorizar legibilidad y estados antes del 15-dic-2026 23:59; renderizado a 390 px **NO VERIFICADO**.

Base: HEAD `982fab348ed4632705b64e6597d9bd7e96993d78`. Leídos `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, este `intent.md` y la síntesis de voz. Aplicada la skill `web-design-guidelines` con su copia local. Modelo: GPT-6; variante y esfuerzo efectivos: **NO VERIFICADO**.

**Discrepancia de entrada:** `git hash-object intent.md` = `b63bd49a85ad23313d74e38f576725d1dd157106`; el insumo externo = `f6bd0f944685e949e4cd13165d077fec95c49037`. Ninguno coincide con el hash recibido. Se conserva arriba literalmente, sin afirmar que identifica los archivos leídos. Las rutas y líneas siguientes parten de la raíz del repo.

## Hallazgos priorizados

### Contraste de B1…B10 con la solución actual

«PARCIAL» distingue lo ya satisfecho o útil de lo que falta o contradice los límites; no significa adoptar la recomendación entera.

| Bot | Veredicto | Evidencia y cambio concreto |
|---|---|---|
| B1 · una acción dominante | **PARCIAL** | Ya hay pestañas y sustitución de venta por cobro en móvil (`public/cashier.html:93`, `:223`). No volver a proponer H2. El panel de cambios anterior al ticket aún compite: V08. |
| B2 · estado como bloque | **PARCIAL** | Ya existen bloque, palabra e iconos y más de cuatro estados necesarios (`public/cashier.html:282`; `public/pay.html:77`). Mantener tardío, duplicado y registro sin verificar. Reforzar la confirmación: V02. **NO APLICA** «no se cobró» ante una consulta fallida: podría haber pago sin confirmación disponible; usar V06. |
| B3 · confirmación evidente | **PARCIAL** | El sello depende del estado recibido; la caja ya avisa por voz (`public/cashier.html:334`, `:369`; `public/pay.html:109`, `:118`). Falta jerarquía visual al sol: V02. No hace falta teñir toda la página ni sumar vibración antes de entregar; tampoco retirar la palomita rosa del logotipo, que es marca, no estado. |
| B4 · confianza del pagador | **PARCIAL** | Monto, titular, concepto y vigencia existen (`public/pay.html:55`, `:112`), pero titular/concepto están a 13.6 px y no hay folio ni hora del pago en el contrato público (`backend/router.py:136`). V03. Mostrar al titular real, sin inventar un negocio distinto ni sellos oficiales. |
| B5 · cobros en espera | **CONFIRMADA** | La tira horizontal hereda orden reciente primero y elimina vencidos (`public/cashier.html:88`, `:348`; `backend/core.py:389`). Solo muestra monto y cuenta regresiva; dos ventas iguales se confunden. V01. |
| B6 · contraste al sol | **PARCIAL** | La paleta propia ya tiene buenos contrastes; no se justifica sustituirla (`public/cashier.html:8`; mediciones abajo). Reforzar CTA con el rosa oscuro existente: V05. **NO APLICA** copiar la paleta del otro negocio. |
| B7 · tipografía y dinero | **PARCIAL** | Ya hay fuentes del sistema, monoespaciada y cifras tabulares (`public/cashier.html:8`, `:81`; `public/pay.html:41`). Sí faltan tamaño y agrupación de miles: V04. **NO APLICA** Bricolage/Inter: fuente propia descartada en `docs/changes/2026-12-11-ux-voice-first/synthesis.md:28`. |
| B8 · voz y alternativa táctil | **PARCIAL** | Micrófono fijo, catálogo tocable, transcripción provisional y errores específicos ya existen (`public/cashier.html:91`, `:518`, `:775`, `:778`). Conservarlos; no repetir H3. «Nueva venta» aún pide foco programático (`:466`): comprobar su comportamiento con teclado móvil como cierre de H4, ya decidido, sin levantar otro hallazgo. No cambiar confirmaciones ni inventar ondas de volumen. |
| B9 · español y errores | **PARCIAL** | Predomina español claro, pero quedan «registro manual», «sin entrega automática» y mensajes poco accionables (`public/cashier.html:286`). V06. **NO APLICA** «No llegó el pago… genera otro QR» como mensaje genérico: una desconexión no prueba ausencia de pago y un QR puede seguir vivo. |
| B10 · errores visuales comunes | **PARCIAL** | Caja/pagador comparten paleta; QR blanco de 240 px, sello, listas y movimiento reducido ya existen (`public/cashier.html:25`, `:33`, `:54`; `public/pay.html:7`, `:24`). No hay tabla densa en el reporte liberado (`public/cashier.html:432`). Corregir V07; no afirmar que el QR es ilegible sin probarlo. **NO APLICA** corregir la maqueta azul como si fuera producción: está rotulada (`public/mockup.html:73`) y no se sirve (`backend/router.py:52`). |

### Cambios pendientes, por prioridad

**V01 · Caja / En espera — MEDIO (≤ 1 día).**
Evidencia: `public/cashier.html:348`, `:355`, `:360`; `backend/core.py:389`. Tres QR de igual monto solo se distinguen por segundos restantes; al vencer desaparecen de esta superficie y exigen buscarlos en Reportes. Propuesta: lista vertical sin carrusel, más antiguo primero por `created_at`; fila ≥ 64 px, monto 24 px, concepto 16 px y «#42 · Hace 3 min · Vence en 02:30» a 14 px. Conservar el vencido hasta salir de la vista, con «⌛ Vencido · Revisar cobro», fondo `#e9e6f2` y texto `#1d1a2f` (13.75:1). Abrir el detalle desde esa acción; ofrecer un nuevo cobro solo cuando lo permitan las reglas del servidor. No crear automáticamente otro QR.

**V02 · Caja y pagador / pago confirmado — RÁPIDO (≤ 2 h, CSS).**
Evidencia: `public/cashier.html:19`, `:30`, `:284`; `public/pay.html:18`, `:79`. El aviso de caja mide 16.8 px y el sello 32 px; desde lejos se obliga a leer una frase larga. Propuesta: título de `.e-ok` a 24 px/1.2, sello a 40 px y borde de 6 px en la tarjeta confirmada, con fondo `#e0f5ec` y texto `#0b7a52` (4.70:1). Selectores: caja `#detalle:has(#estado.e-ok)`; pagador `#estado.e-ok + #tarjeta`, pues allí el estado está fuera de la tarjeta. Conservar «confirmado por el servidor» a 16 px. Aplicar solo a los estados confirmados actuales; las excepciones mantienen su advertencia. No volver verde el estado de espera ni añadir confeti.

**V03 · Pagador / destinatario y comprobante — MEDIO (≤ 1 día).**
Evidencia: `public/pay.html:13`, `:57`, `:100`; `backend/router.py:136`. «a [titular] · [concepto]» mezcla identidad con compra en texto pequeño; después de pagar no hay referencia ni hora para explicar en caja qué ocurrió. Propuesta: dos líneas visibles: «Pagas a [titular real]» a 18 px/700 y «[concepto]» a 16 px, ambas `#1d1a2f` sobre blanco (16.92:1). Agregar al contrato una referencia pública del cobro y fecha de pago del servidor; recibo «Folio [referencia] · Pagado a las 14:32». No usar el token del enlace como folio ni la hora de recepción en el navegador como hora de pago. Este último punto requiere backend, no se resuelve con copy.

**V04 · Caja, pagador y reporte / lectura de importes — MEDIO (≤ 1 día).**
Evidencia: `public/cashier.html:52`, `:81`, `:208`; `public/pay.html:41`, `:76`. Total de caja 36.8 px, pagador 44.8 px y formatos sin separador de miles dificultan comparar cantidades. Propuesta: total principal de caja 40 px y pagador 48 px, peso 800, conservar cifras tabulares; `Intl.NumberFormat('es-MX', {minimumFractionDigits:2, maximumFractionDigits:2})` con prefijo `$`: «$1,250.00», unidad «MXN» a 14 px. Subir `.mut` de 13.6 a 16 px en indicaciones operativas y a 14 px en metadatos; etiquetas simuladas ≥ 14 px, nunca ocultas. Verificar cantidades largas y barra inferior a 390 px antes de aplicar globalmente; su ajuste real no se pudo medir.

**V05 · Caja / botón principal al sol — RÁPIDO (≤ 2 h, CSS).**
Evidencia: `public/cashier.html:8`, `:45`, `:46`. El rosa/blanco cumple AA a 4.84:1, pero deja menos margen perceptivo al sol que el resto de la interfaz; no es un incumplimiento AA. Propuesta: `button.p` con fondo `#a8174f` y blanco (7.24:1), altura mínima 56 px; conservar `#d6246e` en marca y acentos. El gris del botón deshabilitado da 3.46:1: conservarlo como deshabilitado, sin confundirlo con una acción disponible. No hace falta un color nuevo.

**V06 · Caja y pagador / errores y excepciones — RÁPIDO (≤ 2 h, microcopy).**
Evidencia: `public/cashier.html:286`, `:290`, `:291`, `:322`; `public/pay.html:81`, `:85`. La jerga exige interpretar qué hacer con una persona esperando; la recomendación externa podría además afirmar falsamente que no hubo cobro. Copy concreto: consulta fallida «No pudimos confirmar el pago. Reintentando. No entregues hasta ver la confirmación.»; vencido «QR vencido. Si ya pagó, toca Revisar pago antes de cobrar otra vez.»; tardío «Llegó un pago fuera de tiempo. Revisa el cobro antes de entregar.»; duplicado «Posible pago duplicado. Revisa ambos pagos y registra la devolución que corresponda.» En el pagador: «Sin conexión. Si ya pagaste, espera la confirmación o avisa en caja. No vuelvas a pagar.» Mantener los estados y decisiones del servidor.

**V07 · Caja / falta la imagen del QR — MEDIO (≤ 1 día).**
Evidencia: `public/cashier.html:125`, `:331`; contraste con la recuperación ya corregida del pagador en `public/pay.html:110`. Si hay `qr_string` pero no imagen, la caja presenta datos técnicos largos en lugar de algo escaneable. Propuesta: ocultar el `<pre>` y mostrar aviso a 16 px «No se pudo mostrar el QR. Comparte el enlace de este cobro.»; conservar «Compartir enlace de pago» y permitir recargar el mismo cobro. No proponer crear otro mientras este siga vivo. Mantener QR negro/blanco, caja blanca de 240 px y separación actual hasta probar escaneo real.

**V08 · Propio · Caja / panel de cambios de productos — RÁPIDO (≤ 2 h, CSS/microcopy).**
Evidencia: `public/cashier.html:113`, `:118`, `:566`. Guardar, deshacer y descartar tienen el mismo peso; la rejilla de dos columnas reparte tres decisiones en dos filas y el botón deshabilitado no explica por sí mismo la espera. Propuesta: `#catSave` en fila completa, ≥ 48 px, fondo `#a8174f` y blanco (7.24:1); segunda fila con Deshacer/Descartar, ≥ 48 px, fondo blanco y tinta (16.92:1). Copy de `catNote`: «Cambios preparados. Cierra o vacía la venta y después toca Guardar productos.» Mantener el guardado diferido y el bloqueo existentes; no añadir guardado automático.

**V09 · Propio · Productos / edición y borrado — MEDIO (≤ 1 día).**
Evidencia: `public/cashier.html:72`, `:594`, `:596`, `:597`. Nombre y precio solo tienen nombres accesibles/placeholder; con valores cargados desaparece la pista visible de qué se edita. Además, ✕ elimina la fila inmediatamente, sin recuperación. Propuesta móvil: nombre en fila completa con etiqueta visible «Producto», debajo campo «Precio (MXN)» de 120 px y botón «Quitar» ≥ 48 px; texto de inputs a 16 px. Marcar la fila como retirada en vez de borrarla, mostrar «Se quitará al guardar» y «Deshacer» hasta guardar. Conservar la lógica vigente del catálogo; no reabrir aquí la decisión de vaciar la cuenta al guardar desde el editor.

**V10 · Propio · WooCommerce / salto al pagador — MEDIO (≤ 1 día).**
Evidencia: `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:178`, `:237`, `:239`. El título inicial solo dice «CoDi» y el botón abre otra pestaña sin avisar; la página anterior continúa recargándose cada 10 s. Esto dificulta reconocer que es el mismo pago. Propuesta: título «Ya Cayó · pagar con CoDi»; botón «Ver QR de pago» y texto adyacente «Se abre otra pestaña. Revisa el titular junto al QR. Vuelve aquí para ver la confirmación del pedido.» Mantener estilos del tema WooCommerce, exigir objetivo ≥ 48 px al validarlo y conservar la confirmación del servidor. No extender a Checkout Blocks ni rediseñar la tienda antes de la entrega.

### Contrastes medidos

Cálculo propio mediante luminancia relativa sRGB y `(Lclaro + 0.05)/(Loscuro + 0.05)`, sobre colores opacos del CSS; no es medición de una pantalla bajo sol.

| Texto / fondo | Relación |
|---|---:|
| `#1d1a2f` / `#ffffff` | 16.92:1 |
| `#1d1a2f` / `#e9e6f2` | 13.75:1 |
| `#5d5873` / `#ffffff` | 6.75:1 |
| `#5d5873` / `#e9e6f2` | 5.49:1 |
| `#ffffff` / `#d6246e` | 4.84:1 |
| `#ffffff` / `#a8174f` | 7.24:1 |
| `#0b7a52` / `#e0f5ec` | 4.70:1 |
| `#8a5a00` / `#fff1d0` | 5.29:1 |
| `#a1262b` / `#fde8e8` | 6.33:1 |
| `#33308a` / `#e8e6fb` | 8.88:1 |

## Qué NO tocar

- Rosa propio, tinta, ticket dentado y sello; fuentes locales. Sin paleta ajena, imágenes decorativas ni nueva fuente.
- Pestañas, venta separada del cobro, transcripción provisional sin ejecutarla, estados de creación y reporte que distingue confirmado/no verificado (`public/cashier.html:342`, `:441`, `:778`). No repetirlos como pendientes.
- Advertencias y rótulos de simulación, titular real, confirmación del servidor, excepciones y un cobro vivo por orden (`CLAUDE.md:23`, `:24`, `:42`). La guía CoDi es un método, no la marca.
- Maqueta: conservar «MAQUETA · datos de ejemplo, nada es real» y «perfil ficticio». Su azul, tablas y QR decorativo son anteriores; no trasladarlos al producto ni invertir en rehacerla para producción (`public/mockup.html:8`, `:73`, `:208`; `backend/router.py:52`).
- Decisiones de voz de la síntesis: sin ondas ficticias ni confeti; no ampliar vocabulario ni cambiar confirmaciones desde una revisión visual.

## Orden sugerido de aplicación

1. V06, V02, V05 y V08: cambios rápidos; primero distinguir espera, confirmación y excepción sin falsas certezas.
2. V07 y V01: recuperación del QR e identificación de cobros. Mantener pruebas de estados; renderizar casos iguales/vencidos.
3. V04 y primera parte de V03: tamaños, formato y destinatario; comprobar a 390 px con «$1,250.00», nombres largos y teclado abierto. Completar folio/hora solo con datos del servidor.
4. V09 y V10: editor y tienda; validar con su flujo y tema reales. Si falta tiempo, conservarlos como pendientes explícitos. Ningún rediseño GRANDE entra en esta propuesta.

## NO VERIFICADO

- Sin capturas: Chrome normal terminó con código 134; Chromium headless 1255 con código 133, `bootstrap_check_in … Permission denied (1100)`. El sandbox impidió arrancar el navegador. No se midieron layout, botones partidos, desbordamiento, teclado, foco, safe area ni posición del QR a 390 px; las observaciones de geometría parten de CSS, no de capturas.
- GET público a `https://pey.drkingsia.com/`: 200; HTML descomprimido idéntico byte por byte a `public/cashier.html`. No se inició sesión ni se probaron pagos; pagador y estados revisados por código, no en producción.
- WooCommerce sin instalación/tema renderizados: solo se verificó el PHP y su HTML/copy; colores, tamaños efectivos y Checkout Blocks no verificados. La maqueta se leyó completa, sin renderizar.
- Escaneo, margen real del QR generado por pey, reflejos, brillo físico, vibración, reconocimiento de voz con ruido y prueba de cinco segundos con cajero real: no verificados. La web no garantiza aumentar el brillo del dispositivo.
- No se corrieron `node --test && sh scripts/py-test.sh`: no cambió código; este informe no certifica pagos, idempotencia ni seguridad del backend. No se invocaron flujos exclusivos de Claude como sustitutos de verificación.
