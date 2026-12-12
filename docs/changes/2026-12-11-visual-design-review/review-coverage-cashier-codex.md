Revisó: codex · hash de entrada: 49e037993828113e41fb0d78fb4c300b64f50e03

Discrepancia de entrada: el hash actual de `intent.md` es `b63bd49a85ad23313d74e38f576725d1dd157106`, distinto del recibido; se conserva arriba el encabezado solicitado.

Matriz de cobertura · alcance B. Inventario realizado antes de evaluar: **227 ítems**, incluidos estados y ramas de error. Rutas desde la raíz del repo. **OK** = comprobación estática de los criterios aplicables; no certifica uso físico. **HALLAZGO** puede remitir a una revisión previa: **UX-Vxx** = `review-ux-designer-codex.md`; **VIS-Vxx** = `review-visual-codex.md`. Sus numeraciones V01… son independientes. Los **B01–B24** siguientes son aportaciones nuevas; las coincidencias no se vuelven a redactar.

| ID | Elemento / estado inventariado | Archivo:línea | Veredicto |
|---|---|---|---|
| I01 | Marca y encabezado | `public/cashier.html:99` | OK |
| I02 | Avisos con sonido: activo/inactivo y anuncio | `public/cashier.html:101`; `public/cashier.html:467` | OK |
| I03 | Salir y retorno desde memoria | `public/cashier.html:264`; `public/cashier.html:271` | OK |
| I04 | Navegación Cobrar/Reportes/Productos y selección | `public/cashier.html:200`; `public/cashier.html:226` | OK |
| I05 | Cambio de pestaña: scroll y foco | `public/cashier.html:231` | HALLAZGO(UX-V07) |
| I06 | Red: aviso, reintento cada 2 s, recuperación | `public/cashier.html:104`; `public/cashier.html:363`; `public/cashier.html:896` | OK |
| I07 | Red: cuatro acciones deshabilitadas | `public/cashier.html:500` | HALLAZGO(B01) |
| I08 | Sesión vencida/negocio inactivo: aviso al regresar | `public/cashier.html:211`; `public/cashier.html:217`; `public/cashier.html:894` | OK |
| I09 | Retorno a cuenta guardada tras recarga | `public/cashier.html:381`; `public/cashier.html:893` | OK |
| I10 | Foco visible de botones, campos y summary | `public/cashier.html:18` | OK |
| I11 | Tamaño táctil general/CTA/tabs | `public/cashier.html:15`; `public/cashier.html:47`; `public/cashier.html:77` | NO VERIFICADO(CSS: ≥44 px de alto; ancho efectivo de − y geometría sin render) |
| I12 | Barras fijas y área segura inferior | `public/cashier.html:75`; `public/cashier.html:76`; `public/cashier.html:91` | NO VERIFICADO(sin layout/teclado/área segura real) |
| I13 | Sello: animación y movimiento reducido | `public/cashier.html:30`; `public/cashier.html:33` | OK |
| I14 | Barra temporal: movimiento reducido | `public/cashier.html:27`; `public/cashier.html:33` | OK |
| I15 | Pulsación: movimiento reducido | `public/cashier.html:16`; `public/cashier.html:33` | HALLAZGO(B23) |
| I16 | Paleta de texto y superficies semánticas | `public/cashier.html:8`; `public/cashier.html:19` | OK |
| I17 | Lectura al sol y ampliación a 390 px | `public/cashier.html:5`; `public/cashier.html:11`; `public/cashier.html:14` | NO VERIFICADO(sin pantalla física, sol ni zoom real) |
| I18 | Pantalla inicial del usuario con sesión/catálogo cargando | `public/cashier.html:227`; `public/cashier.html:363` | HALLAZGO(B22) |
| I19 | Título Nueva venta y pregunta de captura | `public/cashier.html:144`; `public/cashier.html:146` | OK |
| I20 | Origen por reglas/IA/respaldo/editado | `public/cashier.html:146`; `public/cashier.html:492` | OK |
| I21 | Aviso de uso de voz y privacidad | `public/cashier.html:147`; `public/cashier.html:875` | OK |
| I22 | Navegador sin dictado: alternativa textual | `public/cashier.html:891` | OK |
| I23 | Aviso de texto a OpenRouter | `public/cashier.html:149`; `public/cashier.html:478` | OK |
| I24 | Campo de pedido: nombre, placeholder y Enter | `public/cashier.html:148`; `public/cashier.html:759` | OK |
| I25 | Agregar sin texto | `public/cashier.html:755` | HALLAZGO(B21) |
| I26 | Agregar: pensando/deshabilitado | `public/cashier.html:735`; `public/cashier.html:739` | OK |
| I27 | Agregar: éxito y borrado del texto | `public/cashier.html:751` | OK |
| I28 | Agregar: fallo de servidor/red | `public/cashier.html:753` | OK |
| I29 | Propuesta descartada por edición concurrente | `public/cashier.html:747` | OK |
| I30 | Más de 4 cambios en una frase | `public/cashier.html:743` | OK |
| I31 | Menú: nombre/precio y cantidad seleccionada | `public/cashier.html:152`; `public/cashier.html:518` | HALLAZGO(B17) |
| I32 | Menú: incremento y máximo 20 | `public/cashier.html:518` | HALLAZGO(B16) |
| I33 | Menú: foco tras cada selección | `public/cashier.html:517`; `public/cashier.html:518` | HALLAZGO(UX-V07) |
| I34 | Cuenta vacía: con/sin micrófono | `public/cashier.html:534` | HALLAZGO(UX-V09) |
| I35 | Cuenta armada: nombres, plural, cantidad, subtotal | `public/cashier.html:535`; `public/cashier.html:537` | OK |
| I36 | Restar unidad y eliminar última línea | `public/cashier.html:538` | HALLAZGO(UX-V07) |
| I37 | Total de lista y aviso de cobro de prueba | `public/cashier.html:542`; `public/cashier.html:543` | HALLAZGO(UX-V04) |
| I38 | Vaciar cuenta y propuestas | `public/cashier.html:544`; `public/cashier.html:547` | OK |
| I39 | Confirmación requerida: editaste propuesta | `public/cashier.html:488` | OK |
| I40 | Confirmación requerida: cambiaron precios | `public/cashier.html:476` | OK |
| I41 | Revisa antes de cobrar: dudas y Ya lo revisé | `public/cashier.html:520` | OK |
| I42 | Propuesta pendiente: no agregué/no quité nada | `public/cashier.html:510`; `public/cashier.html:527` | OK |
| I43 | Pendiente por producto desconocido/incompleto | `public/cashier.html:511` | OK |
| I44 | Pendiente por restar más de lo existente | `public/cashier.html:506` | OK |
| I45 | Pendiente por exceder 20 unidades | `public/cashier.html:507` | OK |
| I46 | Descartar propuesta pendiente | `public/cashier.html:531` | HALLAZGO(UX-V07) |
| I47 | Deshabilitado por duda/propuesta/recarga | `public/cashier.html:500` | HALLAZGO(B01) |
| I48 | Barra inferior: presencia según cuenta y vista | `public/cashier.html:340` | OK |
| I49 | CTA Cobrar: importe y creación | `public/cashier.html:342` | HALLAZGO(B01, UX-V04) |
| I50 | Efectivo y transferencia: botones e indicación no verificada | `public/cashier.html:155`; `public/cashier.html:160` | OK |
| I51 | Métodos con cuenta vacía | `public/cashier.html:393` | OK |
| I52 | Creación: carga y bloqueo de las cuatro acciones | `public/cashier.html:396` | HALLAZGO(B01) |
| I53 | Creación: éxito QR y foco del detalle | `public/cashier.html:402`; `public/cashier.html:404` | OK |
| I54 | Registro manual de método: éxito sin verificación | `public/cashier.html:401` | OK |
| I55 | Creación: error genérico/red/proveedor | `public/cashier.html:405` | HALLAZGO(B08) |
| I56 | Creación: catálogo cambió y recarga | `public/cashier.html:407` | OK |
| I57 | Creación: ya tiene QR y redirección al detalle | `public/cashier.html:408` | OK |
| I58 | Creación: venta con otros productos/ya registrada | `backend/router.py:314` | OK |
| I59 | Creación: máximo de cobros vivos | `backend/router.py:328` | HALLAZGO(B16) |
| I60 | Creación: solicitud aún en curso, reintentar | `backend/router.py:332` | OK |
| I61 | Creación: más de 10 productos/IDs inválidos | `backend/catalog.py:96` | HALLAZGO(B16) |
| I62 | Creación: cantidad fuera de 1–20 | `backend/catalog.py:105` | OK |
| I63 | Creación: máximo $50 en vivo | `backend/catalog.py:113` | HALLAZGO(B16) |
| I64 | Otro monto: abrir/cerrar y rótulo de prueba | `public/cashier.html:162`; `public/cashier.html:478` | OK |
| I65 | Otro monto: Concepto y Monto (teclado decimal) | `public/cashier.html:164` | HALLAZGO(B08) |
| I66 | Otro monto: CTA y creación | `public/cashier.html:166`; `public/cashier.html:386` | OK |
| I67 | Otro monto: vacío/cero/negativo/formato inválido | `backend/router.py:363` | HALLAZGO(B08) |
| I68 | Otro monto: máximo $50 | `backend/router.py:367` | HALLAZGO(B08) |
| I69 | Otro monto: éxito y persistencia de campos | `public/cashier.html:400` | OK |
| I70 | Micrófono Hablar/Detener y aria-pressed | `public/cashier.html:197`; `public/cashier.html:876` | OK |
| I71 | Micrófono: aros escuchando/pensando/hablando | `public/cashier.html:94`; `public/cashier.html:766` | HALLAZGO(UX-V05) |
| I72 | Voz: pregunta inicial/reintento | `public/cashier.html:811` | HALLAZGO(UX-V05) |
| I73 | Voz: transcripción provisional y final | `public/cashier.html:777` | OK |
| I74 | Voz: silencio/timeout/ruido/cancelación inicial | `public/cashier.html:812` | OK |
| I75 | Voz: texto demasiado largo y recuperación | `public/cashier.html:812` | OK |
| I76 | Voz: pensando/propuesta incompleta/repetición | `public/cashier.html:816` | HALLAZGO(UX-V05) |
| I77 | Voz: no pudo armar/sigue con dudas | `public/cashier.html:818` | OK |
| I78 | Voz: total y algo más/cómo paga | `public/cashier.html:827` | HALLAZGO(UX-V05) |
| I79 | Voz: solicitud mixta/no entendida | `public/cashier.html:835` | HALLAZGO(UX-V05) |
| I80 | Voz: más productos/quitar y dudas | `public/cashier.html:837` | OK |
| I81 | Voz: límite de 15 vueltas | `public/cashier.html:831` | OK |
| I82 | Voz: ya no/listo, seleccionar método | `public/cashier.html:844` | HALLAZGO(UX-V05) |
| I83 | Voz: método junto a producto | `public/cashier.html:850` | HALLAZGO(UX-V05) |
| I84 | Voz: tarjeta no disponible | `public/cashier.html:858` | HALLAZGO(UX-V05) |
| I85 | Voz: cuenta vacía al confirmar | `public/cashier.html:862` | OK |
| I86 | Voz: monto de prueba/no verificado y frase explícita | `public/cashier.html:864` | HALLAZGO(UX-V05) |
| I87 | Voz: confirmación inválida/tardía/cuenta cambió | `public/cashier.html:869` | OK |
| I88 | Voz: creación y resultado final | `public/cashier.html:870` | OK |
| I89 | Voz: micrófono bloqueado/no presente/servicio sin red | `public/cashier.html:775` | OK |
| I90 | Voz: fallo de síntesis/fallo genérico | `public/cashier.html:774`; `public/cashier.html:879` | OK |
| I91 | Voz: detener a mano/cambiar de pestaña | `public/cashier.html:233`; `public/cashier.html:807` | OK |
| I92 | Voz: avisos de pago en cola | `public/cashier.html:293`; `public/cashier.html:880` | HALLAZGO(UX-V01) |
| I93 | En espera: grupo, aparición y ocultamiento | `public/cashier.html:112`; `public/cashier.html:348` | OK |
| I94 | En espera: botones, selección y cuenta regresiva | `public/cashier.html:354` | HALLAZGO(UX-V02 / VIS-V01) |
| I95 | En espera: identificación de ventas del mismo monto | `public/cashier.html:355` | HALLAZGO(UX-V02 / VIS-V01) |
| I96 | En espera: abrir detalle/scroll/foco | `public/cashier.html:356` | HALLAZGO(UX-V07) |
| I97 | En espera: desaparición por vencimiento/fallo de red | `public/cashier.html:348` | HALLAZGO(UX-V01) |
| I98 | Cobros recientes: título y nota de importes de prueba | `public/cashier.html:190` | HALLAZGO(UX-V08 / VIS-V04) |
| I99 | Cobros recientes: vacío | `public/cashier.html:192`; `public/cashier.html:298` | HALLAZGO(B13) |
| I100 | Cobros recientes: filas, concepto, folio y monto | `public/cashier.html:303` | HALLAZGO(UX-V08 / VIS-V04) |
| I101 | Cobros recientes: selección al detalle | `public/cashier.html:305`; `public/cashier.html:312` | HALLAZGO(UX-V07) |
| I102 | Cobros recientes: foco al refrescar estado | `public/cashier.html:300` | HALLAZGO(UX-V07) |
| I103 | Etiqueta Esperando | `public/cashier.html:280` | OK |
| I104 | Etiqueta Pagado | `public/cashier.html:275` | HALLAZGO(B07) |
| I105 | Etiqueta Entregado | `public/cashier.html:274` | OK |
| I106 | Etiqueta Entregado + duplicado | `public/cashier.html:274` | OK |
| I107 | Etiqueta En caja | `public/cashier.html:276` | OK |
| I108 | Etiqueta Pago extra | `public/cashier.html:276` | OK |
| I109 | Etiqueta Monto no coincide | `public/cashier.html:277` | HALLAZGO(B07) |
| I110 | Etiqueta Pago tardío | `public/cashier.html:278` | HALLAZGO(B07) |
| I111 | Etiqueta Vencido | `public/cashier.html:279` | OK |
| I112 | Cobros recientes: ventas directas en efectivo/transferencia | `backend/router.py:273` | HALLAZGO(B13) |
| I113 | Cobros recientes: tope de consulta/sale de lista | `public/cashier.html:319` | OK |
| I114 | Detalle: importe, folio, concepto y importe real de prueba | `public/cashier.html:121`; `public/cashier.html:323` | HALLAZGO(UX-V04, UX-V08 / VIS-V04) |
| I115 | Detalle: Nueva venta y foco en captura | `public/cashier.html:466` | OK |
| I116 | Detalle: esperando y captura no válida | `public/cashier.html:283` | OK |
| I117 | Detalle: QR PNG y alt | `public/cashier.html:124`; `public/cashier.html:329` | NO VERIFICADO(sin QR escaneado ni render de imagen) |
| I118 | Detalle: QR solo como texto | `public/cashier.html:125`; `public/cashier.html:331` | HALLAZGO(VIS-V07) |
| I119 | Detalle: error al cargar imagen | `public/cashier.html:124`; `public/cashier.html:330` | HALLAZGO(B24) |
| I120 | Detalle: cuenta regresiva y role timer | `public/cashier.html:126`; `public/cashier.html:332` | OK |
| I121 | Detalle: progreso temporal y aria-hidden | `public/cashier.html:127`; `public/cashier.html:335` | OK |
| I122 | Detalle: cero segundos antes de polling/vencimiento | `public/cashier.html:333` | NO VERIFICADO(ventana 0–2 s inferida; no temporización bancaria real) |
| I123 | Detalle: estado confirmado/pagado | `public/cashier.html:284` | HALLAZGO(B07, VIS-V02) |
| I124 | Detalle: estado entregado | `public/cashier.html:285` | HALLAZGO(VIS-V02) |
| I125 | Detalle: sello Ya cayó | `public/cashier.html:123`; `public/cashier.html:334` | HALLAZGO(VIS-V02) |
| I126 | Detalle: duplicado y sello ×2 | `public/cashier.html:286`; `public/cashier.html:334` | OK |
| I127 | Detalle: estado En caja y QR que deja de valer | `public/cashier.html:287` | OK |
| I128 | Detalle: extra después de cobro en caja | `public/cashier.html:288` | HALLAZGO(VIS-V06) |
| I129 | Detalle: monto no coincide | `public/cashier.html:289` | HALLAZGO(B07, VIS-V06) |
| I130 | Detalle: vencido y vigilancia 30 min | `public/cashier.html:290` | HALLAZGO(VIS-V06) |
| I131 | Detalle: tardío, sin entrega automática | `public/cashier.html:291` | HALLAZGO(B07, VIS-V06) |
| I132 | Detalle: estados combinados pagado + excepción | `public/cashier.html:273` | HALLAZGO(B07) |
| I133 | Detalle: red fallida con estado anterior | `public/cashier.html:322` | HALLAZGO(VIS-V06) |
| I134 | Pagó de otra forma: summary y métodos | `public/cashier.html:129` | OK |
| I135 | Pagó de otra forma: confirmación nativa | `public/cashier.html:419` | NO VERIFICADO(confirm nativo sin navegador operativo) |
| I136 | Pagó de otra forma: solicitud en curso | `public/cashier.html:420` | HALLAZGO(B11) |
| I137 | Pagó de otra forma: éxito | `public/cashier.html:422` | HALLAZGO(B11) |
| I138 | Pagó de otra forma: error/carrera con pago confirmado | `public/cashier.html:424` | HALLAZGO(B11) |
| I139 | Pagó de otra forma: oculto por estado/red/tienda | `public/cashier.html:337` | OK |
| I140 | Revisar pago: visibilidad | `public/cashier.html:336` | OK |
| I141 | Revisar pago: carga y bloqueo | `public/cashier.html:459` | HALLAZGO(B05) |
| I142 | Revisar pago: éxito sin cambio | `public/cashier.html:459` | HALLAZGO(B05) |
| I143 | Revisar pago: fallo HTTP | `public/cashier.html:459` | OK |
| I144 | Revisar pago: respuesta 200 con ok:false | `backend/router.py:303` | HALLAZGO(B05) |
| I145 | Compartir enlace: hoja nativa | `public/cashier.html:464` | NO VERIFICADO(hoja nativa sin dispositivo) |
| I146 | Compartir enlace: copiado | `public/cashier.html:464` | OK |
| I147 | Compartir enlace: cancelado/fallo de permisos | `public/cashier.html:464` | HALLAZGO(UX-V10) |
| I148 | Detalle: avisos de otro cobro al cambiar selección | `public/cashier.html:139`; `public/cashier.html:140`; `public/cashier.html:316` | HALLAZGO(B12) |
| I149 | Detalle: pérdida del cobro seleccionado | `public/cashier.html:319` | OK |
| I150 | Reportes: Hoy y fecha del corte | `public/cashier.html:187`; `public/cashier.html:441` | HALLAZGO(B04) |
| I151 | Reportes: primera carga/actualización en curso | `public/cashier.html:432` | HALLAZGO(B04) |
| I152 | Reportes: Confirmado hoy (CoDi), monto real | `public/cashier.html:440` | OK |
| I153 | Reportes: nota de total de lista/prueba | `public/cashier.html:440` | HALLAZGO(UX-V04) |
| I154 | Reportes: total de efectivo/transferencia sin verificar | `public/cashier.html:441` | OK |
| I155 | Reportes: tres filas por método, conteos e importes | `public/cashier.html:437`; `public/cashier.html:444` | OK |
| I156 | Reportes: barras proporcionales y denominador | `public/cashier.html:438`; `public/cashier.html:443` | HALLAZGO(B14) |
| I157 | Reportes: Más vendidos, unidades | `public/cashier.html:447` | OK |
| I158 | Reportes: Producto retirado | `public/cashier.html:449` | OK |
| I159 | Reportes: Más vendidos sin datos | `public/cashier.html:447` | HALLAZGO(B15) |
| I160 | Reportes: excepciones extra/duplicado/tardío/monto | `public/cashier.html:451` | HALLAZGO(VIS-V06) |
| I161 | Reportes: excepciones sin datos | `public/cashier.html:451` | HALLAZGO(B15) |
| I162 | Reportes: abrir/resolver excepción | `public/cashier.html:452` | HALLAZGO(VIS-V06) |
| I163 | Reportes: ceros/sin movimientos | `public/cashier.html:438` | HALLAZGO(B15) |
| I164 | Reportes: error de consulta | `public/cashier.html:455` | HALLAZGO(B04) |
| I165 | Reportes: Actualizar, feedback de éxito | `public/cashier.html:189`; `public/cashier.html:457` | HALLAZGO(B04) |
| I166 | Reportes: vigencia tras pago/en medianoche | `public/cashier.html:235`; `public/cashier.html:896` | HALLAZGO(B04) |
| I167 | Productos: título, primera carga | `public/cashier.html:171`; `public/cashier.html:236` | HALLAZGO(B22) |
| I168 | Productos: carga fallida/recuperación | `public/cashier.html:236` | HALLAZGO(B22) |
| I169 | Productos: filas y columnas nombre/precio/borrar | `public/cashier.html:72`; `public/cashier.html:592` | HALLAZGO(VIS-V09) |
| I170 | Productos: campo nombre, etiqueta y límite | `public/cashier.html:594` | HALLAZGO(B08, VIS-V09) |
| I171 | Productos: campo precio, etiqueta y decimal | `public/cashier.html:595` | HALLAZGO(B08, VIS-V09) |
| I172 | Productos: botón borrar y eliminación directa | `public/cashier.html:597` | HALLAZGO(VIS-V09) |
| I173 | Productos: agregar fila y foco | `public/cashier.html:180`; `public/cashier.html:717` | OK |
| I174 | Productos: edición manual, dirty y cambio visual | `public/cashier.html:79`; `public/cashier.html:604` | HALLAZGO(B20) |
| I175 | Productos: lista vacía y máximo 30 | `backend/catalog.py:65` | HALLAZGO(B08) |
| I176 | Productos: dictar cambios y detener | `public/cashier.html:172`; `public/cashier.html:884` | OK |
| I177 | Productos: ayuda, ejemplo y privacidad de voz | `public/cashier.html:173` | HALLAZGO(UX-V08 / VIS-V04) |
| I178 | Productos: escucha/transcripción/silencio | `public/cashier.html:612`; `public/cashier.html:887` | OK |
| I179 | Productos: reglas no entienden, sin IA | `public/cashier.html:625` | OK |
| I180 | Productos: pensando con IA | `public/cashier.html:617` | OK |
| I181 | Productos: respuesta obsoleta/cancelada | `public/cashier.html:621` | OK |
| I182 | Productos: error de IA/red | `public/cashier.html:623` | OK |
| I183 | Productos: resumen sin guardar y con IA | `public/cashier.html:634` | HALLAZGO(B20) |
| I184 | Productos: nuevo/precio anterior→nuevo | `public/cashier.html:627` | OK |
| I185 | Productos: tachado de eliminados y restaurar | `public/cashier.html:79`; `public/cashier.html:597`; `public/cashier.html:629` | HALLAZGO(B20, VIS-V09) |
| I186 | Productos: lectura de diferencias y aviso vacía cuenta | `public/cashier.html:664` | HALLAZGO(UX-V05) |
| I187 | Productos: sin cambios/falta nombre o precio | `public/cashier.html:661` | HALLAZGO(B08) |
| I188 | Productos: muchos cambios, revisar pantalla | `public/cashier.html:663` | OK |
| I189 | Productos: guarda los cambios/otra edición | `public/cashier.html:667` | HALLAZGO(UX-V05) |
| I190 | Productos: timeout/borrador cambió/sí inválido/cancelado | `public/cashier.html:671` | OK |
| I191 | Productos: error de voz/síntesis | `public/cashier.html:887` | OK |
| I192 | Foto: disponibilidad según IA y botón | `public/cashier.html:175`; `public/cashier.html:478` | OK |
| I193 | Foto: aviso privacidad | `public/cashier.html:176` | OK |
| I194 | Foto: selector/cámara/cancelar/misma foto | `public/cashier.html:174`; `public/cashier.html:706` | NO VERIFICADO(cámara/selector nativos sin dispositivo) |
| I195 | Foto: comprimir y carga Leyendo la foto | `public/cashier.html:682`; `public/cashier.html:710` | OK |
| I196 | Foto: error de formato/peso/API | `public/cashier.html:690`; `public/cashier.html:715` | OK |
| I197 | Foto: miniatura y alt | `public/cashier.html:177`; `public/cashier.html:713` | NO VERIFICADO(imagen sin render ni dimensiones medidas) |
| I198 | Foto: actualizar existentes/agregar sin borrar | `public/cashier.html:694` | HALLAZGO(B03) |
| I199 | Foto: falta precio | `public/cashier.html:698` | HALLAZGO(B08) |
| I200 | Foto: nada cambia/no encontró productos | `public/cashier.html:704` | OK |
| I201 | Foto: respuesta tardía y borrador editado | `public/cashier.html:714` | HALLAZGO(B03) |
| I202 | Foto: Revisar y guardar, segunda confirmación | `public/cashier.html:727` | OK |
| I203 | Guardar editor: botón y bloqueo durante solicitud | `public/cashier.html:181`; `public/cashier.html:720` | HALLAZGO(B09) |
| I204 | Guardar editor: aviso de cuenta vaciada | `public/cashier.html:182` | HALLAZGO(UX-V06) |
| I205 | Guardar editor: éxito y recarga | `public/cashier.html:723` | HALLAZGO(B09) |
| I206 | Guardar editor: error y conservar borrador | `public/cashier.html:725` | HALLAZGO(B02) |
| I207 | Guardar editor: conflicto de versión/reabrir | `public/cashier.html:725` | HALLAZGO(B02) |
| I208 | Guardar editor: nombre/precio/repetido inválido | `backend/catalog.py:71` | HALLAZGO(B08) |
| I209 | Guardar editor: respuesta PUT correcta, GET fallido | `public/cashier.html:723` | HALLAZGO(B10) |
| I210 | Guardar editor: edición concurrente mientras guarda | `public/cashier.html:719` | HALLAZGO(B09) |
| I211 | Borrador editor: volver de otra pestaña/recargar/salir | `public/cashier.html:236`; `public/cashier.html:591` | HALLAZGO(B02, B19) |
| I212 | Panel pendiente: visibilidad y título | `public/cashier.html:113`; `public/cashier.html:564` | HALLAZGO(VIS-V08) |
| I213 | Panel pendiente: líneas/resumen de cambios | `public/cashier.html:115`; `public/cashier.html:563` | OK |
| I214 | Panel pendiente: instrucciones de voz en productos | `public/cashier.html:553` | HALLAZGO(B18) |
| I215 | Panel pendiente: deshacer sin/con historial | `public/cashier.html:555` | OK |
| I216 | Panel pendiente: guardar deshabilitado con venta | `public/cashier.html:566` | HALLAZGO(VIS-V08) |
| I217 | Panel pendiente: nota al cerrar venta | `public/cashier.html:567`; `public/cashier.html:570` | HALLAZGO(B18) |
| I218 | Panel pendiente: descartar | `public/cashier.html:572` | OK |
| I219 | Panel pendiente: guardando y bloqueo | `public/cashier.html:577` | OK |
| I220 | Panel pendiente: éxito | `public/cashier.html:583` | HALLAZGO(B06) |
| I221 | Panel pendiente: fallo manteniendo borrador | `public/cashier.html:585` | OK |
| I222 | Panel pendiente: conflicto/recargar/comparar | `public/cashier.html:586` | OK |
| I223 | Panel pendiente: guardó sin recargar, reintentar | `public/cashier.html:585` | OK |
| I224 | Panel pendiente: botones y retención al cambiar pestaña | `public/cashier.html:118`; `public/cashier.html:564` | HALLAZGO(VIS-V08) |
| I225 | Panel pendiente: borrador al recargar/salir | `public/cashier.html:549` | HALLAZGO(B19) |
| I226 | Lector de pantalla real y orden de anuncios | `public/cashier.html:122`; `public/cashier.html:151`; `public/cashier.html:153` | NO VERIFICADO(sin VoiceOver/TalkBack) |
| I227 | Sol, teclado virtual, zoom y geometría real a 390 px | `public/cashier.html:5`; `public/cashier.html:75` | NO VERIFICADO(Chrome termina 134; jsdom no tiene layout) |

Control de cobertura: **227 filas / 227 ítems**; 106 OK, 110 HALLAZGO, 11 NO VERIFICADO. Ninguna fila sin veredicto.

**Hallazgos nuevos**

Severidad por impacto en el mostrador; Alta no significa automáticamente un P0/P1 de seguridad o de pagos. Tamaños por hallazgo: **RÁPIDO** ≤2 h, CSS/microcopy; **MEDIO** ≤1 día; **GRANDE** no cabe antes del 15-dic-2026 23:59. Las estimaciones no garantizan que quepa ejecutar toda la lista. Ningún arreglo debe deducir «pagado» en el cliente.

**B01 · Alta · Editar mientras se crea un cobro reactiva Cobrar · MEDIO.** `public/cashier.html:396`, `:500`, `:518`. Reproducido: Cobrar queda deshabilitado; tocar otro producto llama a `gate()` y vuelve a habilitarlo mientras aún dice «Creando cobro…». También se puede modificar una cuenta que la respuesta terminará vaciando. Incluir la solicitud en curso en la compuerta y congelar la edición de esa venta hasta resolverla. Copy persistente: «Creando cobro. Espera un momento». Reintentar con el mismo identificador; no crear otra venta para resolver la espera.

**B02 · Alta · El conflicto del editor conduce a perder el borrador · MEDIO.** `public/cashier.html:236`, `:601`, `:725`; `backend/router.py:234`. Reproducido: editar Café a $35 → conflicto → `dirty=false` → salir y volver a Productos carga $40 y borra la edición. Conservar el borrador y mostrar diferencias contra la versión actual: «Los precios cambiaron en otra pantalla. Compara tus cambios antes de guardar». Acciones de 48 px: «Comparar cambios» y «Descartar mis cambios». No convertir el error en autorización para sobrescribir ni en descarte automático.

**B03 · Alta · La foto tardía sobrescribe una corrección manual · MEDIO.** `public/cashier.html:707`, `:714`, `:701`; contraste con protección ya existente en `:616`. Durante la lectura solo se bloquea Foto; la respuesta se aplica al borrador actual, sin versión. Reproducido el aplicador: corrección $40 → propuesta de foto $35 → queda $35. Capturar versión del borrador antes de enviar; si cambió, conservar la foto como propuesta separada: «Terminamos de leer la foto, pero editaste los precios. Revisa la propuesta antes de aplicarla». No guardar ni fusionar silenciosamente.

**B04 · Alta · Reportes puede mostrar un “Hoy” viejo y no acusa actualización · MEDIO.** `public/cashier.html:187`, `:235`, `:432`, `:455`, `:896`. Solo se consulta al entrar o pulsar Actualizar; el polling de cobros no actualiza el corte. En la primera espera queda vacío; durante otra conserva cifras sin rótulo y admite solicitudes que pueden resolverse fuera de orden. Mostrar fecha CDMX y «Actualizado a las 14:32»; `role="status"` para «Actualizando reporte…»/«Reporte actualizado». Serializar o descartar respuestas antiguas y refrescar al cambiar los datos y el día. Ante error, conservar cifras con «Datos anteriores. No pudimos actualizar. Reintenta» y botón de 48 px.

**B05 · Media · Revisar pago no dice si terminó ni si falló la consulta bancaria · MEDIO.** `public/cashier.html:459`; `backend/router.py:301`; `backend/core.py:351`. La respuesta puede ser HTTP 200 con `ok:false`; la UI ignora el resultado. Reproducido: ningún aviso, estado Esperando intacto. Durante la petición: «Revisando pago…»; con `ok:true` y sin confirmación: «Revisión terminada. Aún no tenemos un pago confirmado»; con `ok:false`: «No pudimos consultar el pago. Reintenta; si ya pagó, no vuelvas a cobrar». Usar el estado devuelto por el servidor; nunca interpretar la ausencia de error HTTP como confirmación.

**B06 · Media · Guardar productos desde el panel oculta su propio éxito · MEDIO.** `public/cashier.html:117`, `:564`, `:583`, `:589`. Reproducido: `catStatus` contiene «Productos guardados», pero `catPanel` ya está oculto. Con ruido no queda confirmación visual ni un anuncio accesible fiable. Publicar «Productos guardados. Ya puedes usar los nuevos precios» en un `role="status"` fuera del panel, persistente hasta la siguiente edición; mantener el panel cerrado una vez resuelto. Texto de 16 px, `#0b7a52` sobre `#e0f5ec`, **4.70:1**.

**B07 · Alta · Pagado tapa excepciones que sí llegaron del servidor · MEDIO.** `public/cashier.html:273`, `:275`, `:334`; `backend/core.py:379`. Reproducido con `status=paid` y `duplicate=true`: lista «Pagado», sello normal y «Listo para la siguiente venta». También se tapan `invalid`/`late` después de un pago válido; el caso entregado solo contempla duplicado. Conservar el estado confirmado de la venta y añadir un aviso independiente por cada excepción: «Pago confirmado · también hay un pago duplicado por revisar». Mostrar importe/transacciones del servidor y acceso al detalle; aviso `#8a5a00`/`#fff1d0`, **5.29:1**, a 16 px. No degradar ni reconfirmar el pago válido.

**B08 · Media · Los errores de campos no señalan qué corregir · MEDIO.** `public/cashier.html:139`, `:161`, `:164`, `:596`, `:719`; `backend/router.py:366`; `backend/catalog.py:71`. Se delega la validación al servidor y se imprime el error general; «concepto y monto > 0» no identifica el campo, no hay `aria-invalid` ni foco al error. Añadir mensajes asociados: «Escribe qué vas a cobrar», «Escribe un monto mayor a $0.00», «El máximo por cobro es $50.00» y «Este nombre ya existe. Usa otro». En productos, «Precio en MXN · de $0.01 a $1,000.00». Para fallo de proveedor: «No pudimos crear el cobro. Reintenta con esta misma cuenta». Conservar valores y enfocar el primer campo inválido. Texto de 16 px, `#a1262b`/`#fde8e8`, **6.33:1**; validar otra vez en servidor.

**B09 · Alta · Guardar permite seguir editando y luego borra esa edición · MEDIO.** `public/cashier.html:719`, `:720`, `:723`, `:601`. Reproducido: enviar $35, escribir $45 durante el PUT y recibir «Guardado» con $35. El botón se deshabilita, pero sigue diciendo Guardar y no se bloquean filas, Agregar ni dictado/foto. Congelar ese borrador durante el guardado, o conservar una versión posterior como cambios sin guardar. Mostrar «Guardando productos…» en botón y estado vivo; al finalizar, «Productos guardados» solo para la versión enviada. Evitar que un resultado anterior borre una edición posterior.

**B10 · Media · Guardó, pero una recarga fallida se presenta como fallo de guardado · MEDIO.** `public/cashier.html:722`, `:723`, `:725`. Reproducido: PUT correcto, GET falla → mensaje genérico de conexión, versión anterior y Guardar otra vez disponible. Esto invita a reenviar cambios ya persistidos y acaba en conflicto. Separar ambos pasos como ya hace el panel pendiente: «Productos guardados. Falta cargar la lista nueva. Toca Reintentar carga». Botón de 48 px que solo repita GET; impedir vender con precios anteriores hasta leer la lista confirmada.

**B11 · Media · Pagó de otra forma no muestra actividad durante el registro · MEDIO.** `public/cashier.html:419`, `:420`, `:425`. Tras confirmar, ambos botones siguen activos y sin texto de progreso mientras se concilia y registra. La persona puede repetir o probar el otro método. Deshabilitar ambos hasta la respuesta y mostrar «Registrando efectivo…» o «Registrando transferencia…»; después, método y monto registrados como no verificados. Ante carrera: «Este cobro cambió mientras registrabas. Revisa su estado». Conservar la confirmación previa y la decisión del servidor.

**B12 · Media · Los mensajes del detalle se arrastran al siguiente cobro · MEDIO.** `public/cashier.html:139`, `:140`, `:312`, `:316`, `:463`. Reproducido: #2 muestra «Error del cobro 1» y «Enlace copiado» de #1. `paintDetail()` cambia el cobro sin limpiar ni asociar esos mensajes. Guardar avisos por ID o borrarlos al cambiar selección; al resolver una solicitud, comprobar que todavía corresponde al cobro visible. Copy con identidad: «No pudimos revisar el cobro #42. Reintenta». Mantener los avisos de pago confirmado independientes y persistentes según UX-V01.

**B13 · Media · El historial parece vacío después de registrar efectivo · RÁPIDO.** `public/cashier.html:190`, `:192`, `:401`; `backend/router.py:273`; `backend/core.py:466`. Las ventas directas en efectivo/transferencia crean registros, no órdenes, y no llegan a esa lista. «Aún no hay cobros» contradice lo recién registrado. Ajuste antes de entregar: título «Cobros CoDi recientes»; vacío «Aquí aparecen los cobros CoDi. Los registros de efectivo y transferencia se incluyen en los totales de Hoy». Es un límite del historial actual; añadir detalle de esos registros exigiría otro cambio MEDIO.

**B14 · Baja · Las barras no explican qué dinero comparan en prueba · RÁPIDO.** `public/cashier.html:437`, `:438`, `:443`. El número principal usa centavos realmente confirmados y la barra CoDi usa total de lista, junto a dinero registrado sin verificar. Las cifras están rotuladas, pero el conjunto no tiene título que explique el denominador. Añadir sobre las barras: «Distribución del total de lista: incluye efectivo y transferencias sin verificar. En prueba no representa el dinero recibido». Texto de 16 px, `#1d1a2f`/blanco, **16.92:1**. Conservar «Confirmado hoy» con el importe real; no sumar dinero no verificado como confirmado.

**B15 · Baja · El reporte omite las secciones vacías y deja incierto si cargaron · RÁPIDO.** `public/cashier.html:447`, `:451`. Con cero movimientos solo aparecen ceros; Más vendidos y Excepciones desaparecen. Mantener encabezados y textos: «Todavía no hay ventas para mostrar productos» y «No hay pagos por revisar en este corte». Para todo vacío: «Aún no hay movimientos hoy. Puedes crear una venta en Cobrar». Texto de 16 px; no presentar estos mensajes mientras se carga o falló la consulta. La distinción de carga/error la resuelve B04.

**B16 · Media · Los límites se descubren por silencio o después de cobrar · MEDIO.** `public/cashier.html:518`; `backend/catalog.py:19`, `:97`, `:113`; `backend/router.py:328`. Reproducido: la pulsación 21 deja el botón activo, cantidad 20 y cero feedback. Tampoco se anticipan 10 productos distintos, $50 en vivo ni el máximo de QR vivos. Avisar junto al control: «Máximo 20 unidades de este producto»; antes de enviar, «La cuenta admite hasta 10 productos distintos»/«El máximo por cobro es $50.00»; para capacidad, «Ya hay 3 cobros en espera. Abre uno o espera a que venza». Deshabilitar el incremento en el límite, mantener la resta. Límites derivados del contrato vigente, sin ampliarlos.

**B17 · Media · El nombre accesible del producto oculta precio y cantidad · MEDIO.** `public/cashier.html:518`. El botón dice visualmente «20× Café $30.00», pero `aria-label="Agregar Café"` sustituye ese contenido en su nombre accesible. Una persona con lector no puede comparar el precio antes de agregar ni conocer la selección en ese control. Incluir «Agregar Café, 30 pesos. En la cuenta: 2» y anunciar de forma breve el nuevo total. Mantener el texto visible y los nodos de los controles; la pérdida de foco ya está en UX-V07.

**B18 · Baja · El dictado promete un guardado automático que no existe · RÁPIDO.** `public/cashier.html:559`, `:570`, `:566`. Después de proponer precios dice «Se guardan al cerrar la venta», aunque se requiere tocar Guardar productos. Al cerrar se habla otra instrucción; con ruido la primera promesa queda como explicación principal. Sustituir por «Quedan pendientes. Cuando termines o vacíes la cuenta, toca Guardar productos». Mostrar el mismo texto en `catNote`; conservar el botón y el bloqueo. Complementa la jerarquía del panel de VIS-V08 sin repetirla.

**B19 · Media · Los dos borradores de productos se pierden al recargar sin advertencia · MEDIO.** `public/cashier.html:549`, `:591`, `:893`, `:265`. Solo se persiste la cuenta de venta; el borrador del editor y el panel pendiente viven en memoria. El panel puede estar oculto al navegar, sin señal de que queda trabajo sin guardar. Mostrar «Productos · cambios sin guardar» y advertir al recargar o salir cuando haya borrador: «Tienes cambios de productos sin guardar». Ofrecer guardar o descartar al salir desde la app y conservar ambos al cambiar de pestaña. Mantener su aislamiento por sesión; no recuperar borradores de otra cuenta.

**B20 · Media · El resumen de cambios deja de corresponder al borrador · MEDIO.** `public/cashier.html:597`, `:604`, `:629`, `:634`. Dictar «quita el jugo» y pulsar ✕ restaura la fila, pero el resumen sigue diciendo «Se quita: Jugo»; corregir después un precio tampoco actualiza ese resumen. La edición manual no aplica las marcas `data-changed`. Recalcular las diferencias contra la versión guardada después de cada cambio: «Jugo: se conserva»/«Café: $30.00 → $35.00», y nombrar el control restaurador «Deshacer retiro de Jugo». Mostrar siempre «Cambios sin guardar». El borrado recuperable general ya está en VIS-V09.

**B21 · Baja · Agregar vacío acepta el toque sin responder · RÁPIDO.** `public/cashier.html:755`. El botón está activo y retorna sin feedback si hay espacios o campo vacío; al sol puede parecer que no detectó el toque. En esa rama mostrar «Escribe lo que vas a cobrar o toca un producto» en el estado vivo junto al campo. No disparar una consulta ni vaciar la cuenta. Texto de 16 px, `#5d5873`/blanco, **6.75:1**.

**B22 · Media · La carga inicial de productos no tiene estado ni reintento local · MEDIO.** `public/cashier.html:227`, `:236`, `:367`, `:600`. Mientras espera catálogo, Cobrar parece una cuenta sin productos y Productos muestra filas vacías con Guardar activo; si falla, solo queda texto de error o aviso global. Mostrar «Cargando productos…» con `aria-busy`; deshabilitar edición y Guardar hasta leer la versión. Ante fallo: «No pudimos cargar tus productos. Revisa la conexión y toca Reintentar», botón de 48 px que repita la lectura. Distinguirlo del catálogo verdaderamente vacío de UX-V09.

**B23 · Baja · Reducir movimiento conserva la transformación de pulsación · RÁPIDO.** `public/cashier.html:16`, `:33`. La regla reduce transiciones y sello, pero no `translateY(1px) scale(.99)` de `:active`. Completar el media query con `button:active:not(:disabled) { transform:none; }`; conservar feedback de fondo/borde y foco. Es un residuo de amplitud pequeña, ya señalado sin ID en «Qué NO tocar / Acceso y movimiento» de la revisión UX; no lo trato como bloqueo.

**B24 · Media · Existe PNG, pero si no se puede mostrar no hay recuperación · MEDIO.** `public/cashier.html:124`, `:329`, `:331`. El código decide el fallback por presencia de `qr_image`, sin `error` del `<img>`. Una imagen no decodificable deja el QR roto y no muestra alternativa ni aviso. Añadir manejador que oculte la imagen y muestre «No se pudo mostrar el QR. Comparte el enlace de este cobro o vuelve a cargarlo», con acciones de 48 px y `role="status"`. Reusar el mismo cobro. Es una rama adicional a VIS-V07, que ya cubre imagen ausente y JSON técnico.

**Coincidencias y diferencias respecto de las revisiones previas**

Se leyeron completas al terminar inventario y comprobaciones. La matriz remite directamente a los hallazgos vigentes: identidad de QR iguales (UX-V02/VIS-V01), pago confirmado invisible en otra venta (UX-V01), monto de prueba (UX-V04), instrucciones de voz solo habladas (UX-V05), venta vaciada al guardar (UX-V06), foco (UX-V07), lectura al sol (UX-V08/VIS-V04), catálogo vacío (UX-V09), compartir silencioso (UX-V10), jerarquía de confirmación (VIS-V02), excepciones/copy (VIS-V06), QR ausente (VIS-V07), panel pendiente (VIS-V08) y editor/borrado (VIS-V09). No son 14 hallazgos nuevos ni se suman de nuevo a B01–B24.

Corrección a la lectura anterior: las excepciones existen en el modelo, pero la precedencia de `label()` no las mantiene todas visibles al estar pagado/entregado (B07). El reporte distingue dinero confirmado/no verificado correctamente; eso no verifica su vigencia, feedback ni errores (B04). Los avisos de voz no sustituyen feedback visual en ruido. La ayuda para devolver sigue siendo un límite: VIS-V06 no equivale a tener registro de devoluciones en esta UI; no se propone una devolución por API ni un control ficticio.

**Criterios y contraste medido**

Se aplicaron a cada ítem: jerarquía/foco visual; actividad y finalización; vacío, carga, éxito, error, vencimiento, red, sesión y deshabilitado cuando corresponden; recuperación; contraste; objetivo táctil; foco/teclado; nombre/roles/anuncios; tuteo y consistencia de términos; movimiento reducido; lectura exterior; consistencia entre pestañas. «No aplica» al criterio de un ítem no elimina la fila. Por ejemplo, un rótulo estático no necesita estado enviando. Los defectos observables por código aparecen en la matriz aunque no se haya renderizado; los OK no prueban los aspectos físicos pendientes I11/I12/I17/I226/I227.

Colores de `public/cashier.html:8`, `:18`, `:21`, `:45`, `:46`. Cálculo sRGB/WCAG: `(L mayor + 0.05)/(L menor + 0.05)`, redondeado a dos decimales; fondos opacos, sin simular reflejos. Texto normal: referencia AA ≥4.5:1; no texto pertinente ≥3:1. El color no es el único identificador: estados tienen palabras, iconos o selección explícita.

| Uso | Texto / fondo | Contraste | Resultado por código |
|---|---|---:|---|
| Principal | `#1d1a2f` / `#ffffff` | 16.92:1 | AA |
| Secundario | `#5d5873` / `#ffffff` | 6.75:1 | AA |
| Secundario sobre captura | `#5d5873` / `#fff7fb` | 6.42:1 | AA |
| Nota sobre advertencia | `#5d5873` / `#fff1d0` | 6.03:1 | AA |
| Espera | `#33308a` / `#e8e6fb` | 8.88:1 | AA |
| Confirmación | `#0b7a52` / `#e0f5ec` | 4.70:1 | AA |
| Advertencia | `#8a5a00` / `#fff1d0` | 5.29:1 | AA |
| Error | `#a1262b` / `#fde8e8` | 6.33:1 | AA |
| CTA / pestaña activa | `#ffffff` / `#d6246e` (inverso en pestaña) | 4.84:1 | AA |
| Foco, 3 px | `#0b5cd5` / `#ffffff` | 5.99:1 | ≥3:1 |
| Borde de input | `#8c86a6` / `#ffffff` | 3.46:1 | ≥3:1 |
| CTA deshabilitado | `#ffffff` / `#8c86a6` | 3.46:1 | Exento por inactivo; no es fallo AA |
| Separador/tarjeta | `#d3cde6` / `#ffffff` | 1.54:1 | Decorativo; no usar como único indicador de control |

Los min-height declarados son 44 px en botones, 48 px en productos del menú, 56 px en filas/pestañas y 58 px en botón grande (`public/cashier.html:15`, `:47`, `:55`, `:68`, `:77`). No garantizan ancho mínimo: el − sigue sin `min-width:44px` (UX-V07). El foco visible de 3 px ya existe. No se encontró texto principal que falle AA en los pares medidos; subir texto operativo a 16 px y CTA oscuro es la mejora exterior ya documentada en UX-V08/VIS-V05, no otro hallazgo.

**Evidencia, fuentes y límites**

Entrada recibida `49e037993828113e41fb0d78fb4c300b64f50e03`; `git hash-object intent.md` dio **`b63bd49a85ad23313d74e38f576725d1dd157106`**, distinto. Se conserva literalmente el encabezado requerido, sin afirmar que el hash identifica el archivo leído. Base: HEAD **`982fab348ed4632705b64e6597d9bd7e96993d78`**. Modelo: GPT-6; variante y esfuerzo efectivos: **NO VERIFICADO**.

Leídos antes de revisar: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, `intent.md`; se aplicaron las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Skill aplicada: `web-design-guidelines`, leyendo su `SKILL.md` y `~/.claude/reference/web-interface-guidelines.md`. Se revisaron completos `public/cashier.html` y `public/voice.js`; consultas adicionales a `backend/router.py`, `backend/catalog.py`, `backend/core.py`, `backend/reconciliation.py` y pruebas de caja/voz para comprobar contratos, errores y estados. Las dos revisiones previas se abrieron solo al final. Acceso/Cognito, pagador y WooCommerce no se reauditaban en alcance B; sí se incluyeron el cierre/vencimiento de sesión y controles comunes de caja.

GET sin sesión a [la instancia pública](https://pey.drkingsia.com/) completado; HTML descomprimido idéntico byte por byte al local, SHA-256 **`32a3ae1016631b6881ce7fe1b554cedc3811cca63331ca3a79155150ee46f3ae`**. Sin login, credenciales, `.env*`, pagos, mutaciones ni APIs privadas productivas. Los POST/PUT citados en las reproducciones fueron respuestas falsas locales de jsdom, sin red.

Chrome local intentado con `--headless --disable-gpu`, perfil temporal y `about:blank`: termina **134**, sin DOM ni captura. **No hay render a 390 px ni capturas**. Se usó **jsdom**, que ejecuta DOM y lógica pero no calcula layout, píxeles de hitboxes, recortes, contraste de pantalla, posición de barras ni teclado virtual. Tampoco prueba VoiceOver/TalkBack, hoja de compartir, cámara, voz con ruido, foco nativo, wake lock ni escaneo bancario. El significado de roles/ARIA y las reglas de CSS se evaluaron por código; su anuncio/visualización real son **NO VERIFICADOS**. La transcripción y ramas de voz se revisaron por código y pruebas locales, sin permiso de micrófono ni audio real.

Comprobaciones jsdom en scratch `/private/tmp/cashier-coverage-audit/`: pérdida de foco en menú, límite 20 sin feedback, excepciones ocultas al estar pagado, `ok:false` silencioso, portapapeles fallido, mensajes de otro detalle, reactivación de Cobrar en vuelo, pérdida del borrador tras conflicto, aplicación tardía de foto, éxito oculto del panel, reporte sin indicador de carga, edición perdida durante guardado y PUT correcto/GET fallido. Scratch fuera del repo, sin artefactos adicionales en la carpeta del cambio.

Pruebas existentes ejecutadas: `node --test test/cashier.test.js test/cashier-sale.test.js test/voice.test.js` → **38/38 pasan**. No verifican las secuencias nuevas B01–B24 como conjunto. **NO VERIFICADO**: comando completo `node --test && sh scripts/py-test.sh`, Docker/backend real, red intermitente física, reconexión bancaria, idempotencia, entrega real, medianoche real y pagos tardíos/duplicados reales. El informe no certifica seguridad ni funcionamiento bancario.

Prioridad sugerida: B01/B02/B03/B07/B09 protegen la cuenta y la lectura correcta de pagos/precios; B04/B05/B10 evitan decisiones con información incierta. Después, B06/B08/B11/B12/B16/B17/B19/B20/B22/B24. B13/B14/B15/B18/B21/B23 son ajustes cortos. No se requiere una nueva marca ni se propone ningún cambio GRANDE; la suma de los MEDIO exige seleccionar por capacidad antes de la entrega.
