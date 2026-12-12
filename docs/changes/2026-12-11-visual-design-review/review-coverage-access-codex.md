Revisó: codex · hash de entrada: 49e037993828113e41fb0d78fb4c300b64f50e03

## Matriz de cobertura · inventario del alcance A

Rutas desde la raíz. **Criterios aplicados a cada fila:** jerarquía/foco; actividad y finalización; vacío/carga/éxito/error/vencido/offline/sesión/deshabilitado; recuperación; contraste; objetivo táctil; teclado; roles/nombres/anuncios; microcopy; movimiento; sol; consistencia. «OK» acredita lo observable en código/DOM, no render ni uso físico: las limitaciones de geometría, lector y dispositivo se registran en filas propias. Estado no aplicable se considera tal: por ejemplo, un título no tiene estado de envío. Un spinner no es obligatorio si hay feedback textual equivalente.

Para Cognito, las líneas de `infra/stack.py` identifican la configuración; los textos/campos del proveedor proceden del GET de HTML detallado al final, no de un render ni de código propio.

**Referencias sin duplicar:** «UX Vxx» = [review-ux-designer-codex.md](review-ux-designer-codex.md); «VIS Vxx» = [review-visual-codex.md](review-visual-codex.md). Sus IDs V01… se solapan entre documentos: el prefijo distingue el origen. Se leyeron **después** de inventariar y evaluar. Los A01… siguientes son hallazgos adicionales.

| ID | Elemento / estado | Archivo:línea | Veredicto |
|---|---|---|---|
| I01 | Entrada sin JavaScript/módulo fallido | `public/cashier.html:105` | HALLAZGO (A01) |
| I02 | Login inicial sin sesión | `public/cashier.html:105` | OK |
| I03 | Título Entrar a la caja | `public/cashier.html:106` | OK |
| I04 | Entrar con correo y contraseña: reposo | `public/cashier.html:108` | OK |
| I05 | Entrar: consulta /config y PKCE | `public/cashier.html:243` | HALLAZGO (A02) |
| I06 | Entrar: /config sin red | `public/cashier.html:261` | HALLAZGO (A03) |
| I07 | Entrar: /config HTTP fallido o JSON inválido | `public/cashier.html:261` | HALLAZGO (A03) |
| I08 | Entrar: sessionStorage bloqueado | `public/cashier.html:245` | HALLAZGO (A03) |
| I09 | Entrar: crypto/PKCE falla | `public/cashier.html:245` | HALLAZGO (A03) |
| I10 | Usar otra cuenta: reposo | `public/cashier.html:109` | HALLAZGO (A04) |
| I11 | Usar otra cuenta: redirección a logout | `public/cashier.html:264` | HALLAZGO (A06) |
| I12 | Usar otra cuenta: fallo de /config → recarga | `public/cashier.html:264` | HALLAZGO (A06) |
| I13 | Loginerr vacío | `public/cashier.html:107` | OK |
| I14 | Loginerr error de acceso | `public/cashier.html:261` | HALLAZGO (A03) |
| I15 | Código/state/PKCE válido: retorno pendiente | `public/cashier.html:249` | HALLAZGO (A02) |
| I16 | Código/state/PKCE válido: éxito | `public/cashier.html:258` | OK |
| I17 | Retorno: state distinto | `public/cashier.html:253` | HALLAZGO (A03) |
| I18 | Retorno: PKCE ausente | `public/cashier.html:253` | HALLAZGO (A03) |
| I19 | Error OAuth de Cognito | `public/cashier.html:250` | HALLAZGO (A03) |
| I20 | Retorno: código vencido/HTTP de token fallido | `public/cashier.html:255` | HALLAZGO (A03) |
| I21 | Retorno: fetch de token sin red | `public/cashier.html:255` | HALLAZGO (A03) |
| I22 | Retorno: PKCE con JSON corrupto | `public/cashier.html:251` | HALLAZGO (A20) |
| I23 | Retorno: sessionStorage bloqueado | `public/cashier.html:251` | HALLAZGO (A03) |
| I24 | Cognito: marca y esquema visual | `infra/stack.py:47` | HALLAZGO (A25) |
| I25 | Cognito: título y ayuda | `infra/stack.py:87` | HALLAZGO (A25) |
| I26 | Cognito: campo correo | `infra/stack.py:89` | OK |
| I27 | Cognito: campo contraseña | `infra/stack.py:87` | OK |
| I28 | Cognito: iniciar sesión | `infra/stack.py:104` | NO VERIFICADO (no se envió el formulario) |
| I29 | Cognito: correo/contraseña incorrectos | `infra/stack.py:105` | NO VERIFICADO (prohibido autenticar/probar cuentas) |
| I30 | Cognito: cuenta deshabilitada | `infra/stack.py:105` | NO VERIFICADO (prohibido autenticar/probar cuentas) |
| I31 | Cognito: sesión administrada previa y reentrada automática | `infra/stack.py:105` | NO VERIFICADO (no se inició sesión ni se usaron cookies de acceso) |
| I32 | Cognito: olvido de contraseña | `infra/stack.py:90` | HALLAZGO (A25) |
| I33 | Cognito: solicitar código por correo | `infra/stack.py:96` | NO VERIFICADO (no se pidió ni envió código) |
| I34 | Cognito: código incorrecto/vencido | `infra/stack.py:96` | NO VERIFICADO (no se pidió ni envió código) |
| I35 | Cognito: confirmar nueva contraseña | `infra/stack.py:96` | NO VERIFICADO (no se pidió ni envió código) |
| I36 | Cognito: primer acceso y cambio de contraseña temporal | `infra/stack.py:94` | NO VERIFICADO (no se usó contraseña temporal) |
| I37 | Cognito: contraseña nueva rechazada | `infra/stack.py:94` | NO VERIFICADO (no se usó contraseña temporal) |
| I38 | Cognito: autoservicio de alta ausente | `infra/stack.py:89` | OK |
| I39 | Correo de invitación | `infra/stack.py:92` | OK |
| I40 | Correo de verificación/recuperación | `infra/stack.py:96` | OK |
| I41 | Sesión: expiración a las 12 h y 401 | `public/cashier.html:217` | HALLAZGO (A05) |
| I42 | Sesión: descarte de carrito/borradores al volver a entrar | `public/cashier.html:217` | HALLAZGO (A05) |
| I43 | 403 sin negocio | `backend/router.py:217` | HALLAZGO (A04) |
| I44 | API: 403 sin code no_merchant | `public/cashier.html:220` | HALLAZGO (A10) |
| I45 | API: 429/límite de solicitudes | `public/cashier.html:220` | HALLAZGO (A10) |
| I46 | API: 500/error del servidor | `public/cashier.html:220` | HALLAZGO (A10) |
| I47 | API: respuesta no JSON | `public/cashier.html:220` | HALLAZGO (A10) |
| I48 | Salir: reposo | `public/cashier.html:101` | OK |
| I49 | Salir: espera de /config y redirección | `public/cashier.html:264` | HALLAZGO (A06) |
| I50 | Salir: fallo de /config → recarga sin logout remoto | `public/cashier.html:264` | HALLAZGO (A06) |
| I51 | Atrás/BFCache | `public/cashier.html:270` | OK |
| I52 | Cuenta/negocio identificable | `public/cashier.html:99` | HALLAZGO (A07) |
| I53 | Encabezado/marca | `public/cashier.html:100` | OK |
| I54 | Theme-color de caja | `public/cashier.html:6` | OK |
| I55 | Título de caja | `public/cashier.html:7` | HALLAZGO (A19) |
| I56 | Favicon | `backend/router.py:82` | HALLAZGO (A19) |
| I57 | Marca pagador | `public/pay.html:51` | OK |
| I58 | Theme-color pagador | `public/pay.html:3` | HALLAZGO (A19) |
| I59 | Título dinámico pagador | `public/pay.html:94` | OK |
| I60 | Voz: estado inicial | `public/cashier.html:212` | HALLAZGO (A15) |
| I61 | Voz: activar | `public/cashier.html:467` | HALLAZGO (A15) |
| I62 | Voz: silenciar | `public/cashier.html:467` | HALLAZGO (A15) |
| I63 | Aviso hablado: pago retenido durante dictado | `public/cashier.html:293` | HALLAZGO (UX V01) |
| I64 | Aviso hablado: liberación de cola al terminar voz | `public/cashier.html:293` | HALLAZGO (UX V01) |
| I65 | Voz: aviso de pago fuera del cobro seleccionado | `public/cashier.html:369` | HALLAZGO (UX V01) |
| I66 | Avisos: navegador sin speechSynthesis | `public/cashier.html:294` | HALLAZGO (UX V01) |
| I67 | Avisos: speak lanza excepción y se omite | `public/cashier.html:294` | HALLAZGO (UX V01) |
| I68 | Pestaña Cobrar | `public/cashier.html:201` | OK |
| I69 | Pestaña Reportes | `public/cashier.html:202` | OK |
| I70 | Pestaña Productos | `public/cashier.html:203` | OK |
| I71 | Navegación: aria-current y selección visual | `public/cashier.html:228` | OK |
| I72 | Navegación: tres botones nativos de 56 px | `public/cashier.html:228` | OK |
| I73 | Cambio de pestaña y scroll | `public/cashier.html:234` | OK |
| I74 | Cambio de pestaña y foco | `public/cashier.html:234` | HALLAZGO (A17) |
| I75 | Cambio de pestaña con dictado | `public/cashier.html:233` | OK |
| I76 | Recarga y pestaña perdida | `public/cashier.html:224` | HALLAZGO (A19) |
| I77 | Carga inicial con sesión: catálogo pendiente | `public/cashier.html:367` | HALLAZGO (A08) |
| I78 | Carga inicial: órdenes pendientes | `public/cashier.html:368` | HALLAZGO (A08) |
| I79 | Catálogo vacío | `public/cashier.html:534` | HALLAZGO (UX V09) |
| I80 | Carga de catálogo: fallo de red | `public/cashier.html:372` | HALLAZGO (A10) |
| I81 | Carga de catálogo: error HTTP | `public/cashier.html:372` | HALLAZGO (A10) |
| I82 | Órdenes vacías reales | `public/cashier.html:192` | OK |
| I83 | Refresco periódico: normal | `public/cashier.html:362` | OK |
| I84 | Refresco periódico: petición suspendida | `public/cashier.html:215` | HALLAZGO (A09) |
| I85 | Banner red: aparición | `public/cashier.html:104` | HALLAZGO (A10) |
| I86 | Banner red: persistente/scroll | `public/cashier.html:317` | HALLAZGO (A10) |
| I87 | Banner red: reconexión | `public/cashier.html:368` | HALLAZGO (A10) |
| I88 | Detalle offline: último título/estado conservado | `public/cashier.html:322` | HALLAZGO (VIS V06) |
| I89 | Detalle offline: subtítulo de reintento | `public/cashier.html:322` | HALLAZGO (VIS V06) |
| I90 | Deshabilitado por sin conexión | `public/cashier.html:500` | OK |
| I91 | Creando cobro de catálogo: botón fijo | `public/cashier.html:397` | OK |
| I92 | Creando cobro: #ok live y acciones bloqueadas | `public/cashier.html:397` | OK |
| I93 | Creando cobro manual | `public/cashier.html:397` | OK |
| I94 | Registrando efectivo/transferencia | `public/cashier.html:397` | HALLAZGO (A11) |
| I95 | Creación: respuesta recibida y refresh lento | `public/cashier.html:403` | OK |
| I96 | Creación: éxito QR y foco | `public/cashier.html:404` | OK |
| I97 | Creación: éxito manual | `public/cashier.html:401` | OK |
| I98 | Creación: respuesta perdida/error de red | `public/cashier.html:406` | HALLAZGO (A03) |
| I99 | Creación: error de validación del servidor | `public/cashier.html:406` | HALLAZGO (A03) |
| I100 | Creación: conflicto de catálogo | `public/cashier.html:407` | HALLAZGO (A03) |
| I101 | Creación: conflicto cobro existente | `public/cashier.html:408` | HALLAZGO (A17) |
| I102 | Revisar pago: reposo | `public/cashier.html:136` | OK |
| I103 | Revisar pago: pendiente | `public/cashier.html:459` | HALLAZGO (A11) |
| I104 | Revisar pago: termina sin cambios | `public/cashier.html:459` | HALLAZGO (A11) |
| I105 | Revisar pago: error | `public/cashier.html:459` | HALLAZGO (A11) |
| I106 | Pago por caja: confirmación nativa | `public/cashier.html:419` | OK |
| I107 | Pago por caja: petición pendiente | `public/cashier.html:422` | HALLAZGO (A11) |
| I108 | Pago por caja: éxito y refresco | `public/cashier.html:422` | OK |
| I109 | Pago por caja: error | `public/cashier.html:424` | HALLAZGO (A22) |
| I110 | Compartir: pendiente | `public/cashier.html:461` | OK |
| I111 | Compartir: copiado | `public/cashier.html:464` | OK |
| I112 | Compartir: compartido | `public/cashier.html:464` | OK |
| I113 | Compartir: cancelado | `public/cashier.html:464` | OK |
| I114 | Compartir: fallo | `public/cashier.html:464` | HALLAZGO (UX V10) |
| I115 | Err alerta general | `public/cashier.html:161` | HALLAZGO (A21) |
| I116 | Errd alerta detalle | `public/cashier.html:139` | HALLAZGO (A22) |
| I117 | Ok status general | `public/cashier.html:159` | HALLAZGO (A21) |
| I118 | Info status | `public/cashier.html:140` | HALLAZGO (A22) |
| I119 | Propuesta de cuenta: Pensando… | `public/cashier.html:739` | OK |
| I120 | Propuesta: Agregar deshabilitado mientras espera | `public/cashier.html:739` | OK |
| I121 | Pensando cuenta: éxito | `public/cashier.html:752` | OK |
| I122 | Pensando cuenta: respuesta descartada | `public/cashier.html:747` | OK |
| I123 | Pensando cuenta: error | `public/cashier.html:753` | HALLAZGO (A21) |
| I124 | Agregar vacío | `public/cashier.html:756` | HALLAZGO (A03) |
| I125 | Agres: cuenta vacía | `public/cashier.html:534` | OK |
| I126 | Cuenta bloqueada: Revisa antes de cobrar y dudas | `public/cashier.html:520` | OK |
| I127 | Cuenta bloqueada: Ya lo revisé | `public/cashier.html:520` | HALLAZGO (UX V07) |
| I128 | Propuesta no aplicada: título y dudas | `public/cashier.html:527` | OK |
| I129 | Propuesta no aplicada: Descartar | `public/cashier.html:527` | HALLAZGO (UX V07) |
| I130 | Agres: cuenta y actualización | `public/cashier.html:519` | HALLAZGO (UX V07) |
| I131 | Botones de menú y foco | `public/cashier.html:518` | HALLAZGO (UX V07) |
| I132 | Botón quitar y foco | `public/cashier.html:539` | HALLAZGO (UX V07) |
| I133 | Ya lo revisé/Descartar y foco | `public/cashier.html:524` | HALLAZGO (UX V07) |
| I134 | Vaciar y foco | `public/cashier.html:544` | HALLAZGO (UX V07) |
| I135 | Nueva venta y foco | `public/cashier.html:466` | NO VERIFICADO (teclado virtual/390 px; foco DOM sí existe) |
| I136 | En espera: grupo con nombre accesible | `public/cashier.html:112` | HALLAZGO (UX V02) |
| I137 | En espera: botón seleccionado/aria-pressed | `public/cashier.html:112` | HALLAZGO (UX V02) |
| I138 | En espera: monto y cuenta regresiva | `public/cashier.html:112` | HALLAZGO (UX V02) |
| I139 | En espera: foco al seleccionar/desaparecer | `public/cashier.html:356` | HALLAZGO (A17) |
| I140 | Reporte: carga inicial | `public/cashier.html:432` | HALLAZGO (A12) |
| I141 | Reporte: Actualizar pendiente | `public/cashier.html:457` | HALLAZGO (A12) |
| I142 | Reporte: resultado y montos por método | `public/cashier.html:441` | OK |
| I143 | Reporte: día sin ventas/ceros | `public/cashier.html:441` | OK |
| I144 | Reporte: sin más vendidos ni excepciones | `public/cashier.html:441` | OK |
| I145 | Reporte: error | `public/cashier.html:455` | HALLAZGO (A12) |
| I146 | Reporte: barras de proporción | `public/cashier.html:443` | OK |
| I147 | Productos: carga inicial | `public/cashier.html:600` | HALLAZGO (A08) |
| I148 | Productos: carga fallida | `public/cashier.html:236` | HALLAZGO (A03) |
| I149 | Productos: Guardar pendiente | `public/cashier.html:720` | HALLAZGO (A13) |
| I150 | Productos: Guardado | `public/cashier.html:723` | OK |
| I151 | Productos: fallo PUT | `public/cashier.html:725` | HALLAZGO (A03) |
| I152 | Productos: conflicto | `public/cashier.html:725` | HALLAZGO (A13) |
| I153 | Productos: PUT exitoso/recarga fallida | `public/cashier.html:723` | HALLAZGO (A13) |
| I154 | Productos: lectura de foto pendiente | `public/cashier.html:710` | OK |
| I155 | Foto: cambios propuestos | `public/cashier.html:704` | OK |
| I156 | Foto: no cambia nada | `public/cashier.html:704` | OK |
| I157 | Foto: no encontré productos | `public/cashier.html:704` | OK |
| I158 | Foto: fallo al reducir/JPEG pesado | `public/cashier.html:715` | HALLAZGO (A03) |
| I159 | Foto: API falla | `public/cashier.html:715` | HALLAZGO (A03) |
| I160 | Foto: selector cancelado | `public/cashier.html:715` | OK |
| I161 | Productos: revisión y confirmación | `public/cashier.html:728` | OK |
| I162 | Productos: Pensando… en comando con IA | `public/cashier.html:617` | OK |
| I163 | Productos: resumen de cambios sin guardar | `public/cashier.html:617` | OK |
| I164 | Productos: comando ambiguo/error | `public/cashier.html:617` | HALLAZGO (A03) |
| I165 | Productos: respuesta descartada por borrador cambiado | `public/cashier.html:617` | OK |
| I166 | Productos: dictar/cancelar y estado presionado | `public/cashier.html:884` | HALLAZGO (A16) |
| I167 | Productos: agregar/borrar y foco | `public/cashier.html:597` | HALLAZGO (VIS V09) |
| I168 | Panel productos: avisos y regla de bloqueo | `public/cashier.html:566` | HALLAZGO (VIS V08) |
| I169 | Panel productos: Guardando | `public/cashier.html:577` | OK |
| I170 | Panel productos: Guardado | `public/cashier.html:583` | HALLAZGO (A14) |
| I171 | Panel productos: fallo de guardado conserva borrador | `public/cashier.html:585` | HALLAZGO (A03) |
| I172 | Panel productos: conflicto y comparación con nueva lista | `public/cashier.html:585` | HALLAZGO (A03) |
| I173 | Panel productos: guardó pero no recargó | `public/cashier.html:585` | OK |
| I174 | Panel productos: botón Reintentar y ventas bloqueadas | `public/cashier.html:585` | OK |
| I175 | Panel productos: Deshacer habilitado/sin historial | `public/cashier.html:571` | OK |
| I176 | Panel productos: Descartar y limpiar aviso | `public/cashier.html:571` | OK |
| I177 | Hablar: disponible | `public/cashier.html:874` | OK |
| I178 | Hablar: no compatible y alternativa por botones | `public/cashier.html:874` | OK |
| I179 | Hablar: iniciar y Detener | `public/cashier.html:878` | OK |
| I180 | Micrófono: anillo escuchando | `public/cashier.html:94` | OK |
| I181 | Micrófono: anillo pensando | `public/cashier.html:94` | OK |
| I182 | Micrófono: anillo hablando | `public/cashier.html:770` | HALLAZGO (A16) |
| I183 | Escuchando: sin transcripción todavía | `public/cashier.html:784` | OK |
| I184 | Escuchando: transcripción parcial | `public/cashier.html:784` | OK |
| I185 | Escuchando: resultado final y cierre | `public/cashier.html:784` | OK |
| I186 | Micrófono: not-allowed | `public/cashier.html:775` | OK |
| I187 | Micrófono: service-not-allowed | `public/cashier.html:775` | OK |
| I188 | Escuchando: sin micrófono | `public/cashier.html:775` | OK |
| I189 | Escuchando: fallo de red | `public/cashier.html:775` | OK |
| I190 | Micrófono: no-speech/sin texto | `public/cashier.html:801` | OK |
| I191 | Micrófono: aborto por tiempo/cancelación | `public/cashier.html:801` | OK |
| I192 | Escuchando: start lanza excepción | `public/cashier.html:788` | HALLAZGO (A16) |
| I193 | Prompts hablados sin transcripción | `public/cashier.html:767` | HALLAZGO (UX V05) |
| I194 | Voz: silencio/reintentos/agotamiento | `public/cashier.html:794` | HALLAZGO (UX V05) |
| I195 | Voz: cancelación/Detener | `public/cashier.html:807` | HALLAZGO (A23) |
| I196 | Voz: error/excepción de síntesis | `public/cashier.html:774` | OK |
| I197 | Voz: timeout de lectura y detención segura | `public/cashier.html:774` | OK |
| I198 | Voz: pedido demasiado largo | `public/cashier.html:812` | OK |
| I199 | Voz: persisten dudas tras reintentar | `public/cashier.html:812` | OK |
| I200 | Voz: cuenta vacía/cambios incompatibles | `public/cashier.html:812` | OK |
| I201 | Voz: QR listo | `public/cashier.html:872` | HALLAZGO (A21) |
| I202 | Voz: efectivo/transferencia registrado sin verificar | `public/cashier.html:872` | HALLAZGO (A21) |
| I203 | Voz: no pudo crear cobro | `public/cashier.html:872` | HALLAZGO (A21) |
| I204 | Voz: confirmación fuera de 15 s | `public/cashier.html:869` | OK |
| I205 | Voz: ticket cambió tras leer total | `public/cashier.html:869` | OK |
| I206 | Voz: confirmación no explícita/cancelada | `public/cashier.html:869` | OK |
| I207 | Guardar por voz: sin cambios | `public/cashier.html:656` | OK |
| I208 | Guardar por voz: faltan datos | `public/cashier.html:656` | OK |
| I209 | Guardar por voz: más de seis cambios | `public/cashier.html:656` | OK |
| I210 | Guardar por voz: lectura y confirmación explícita | `public/cashier.html:656` | HALLAZGO (UX V05) |
| I211 | Guardar por voz: tiempo agotado/borrador cambió | `public/cashier.html:656` | OK |
| I212 | Guardar por voz: otra corrección y relectura | `public/cashier.html:656` | OK |
| I213 | Guardar por voz: no entendió/cancelado | `public/cashier.html:656` | OK |
| I214 | Guardar por voz: éxito/error de guardado | `public/cashier.html:656` | HALLAZGO (A13) |
| I215 | Detalle: esperando | `public/cashier.html:282` | OK |
| I216 | Detalle: pagado confirmado | `public/cashier.html:282` | OK |
| I217 | Detalle: entregado confirmado | `public/cashier.html:282` | OK |
| I218 | Detalle: entregado + duplicado | `public/cashier.html:282` | HALLAZGO (VIS V06) |
| I219 | Detalle: registrado en caja/no verificado | `public/cashier.html:282` | OK |
| I220 | Detalle: pago extra | `public/cashier.html:282` | HALLAZGO (VIS V06) |
| I221 | Detalle: monto no coincide | `public/cashier.html:282` | HALLAZGO (VIS V06) |
| I222 | Detalle: QR vencido | `public/cashier.html:282` | HALLAZGO (VIS V06) |
| I223 | Detalle: pago tardío | `public/cashier.html:282` | HALLAZGO (VIS V06) |
| I224 | Detalle: temporizador role=timer | `public/cashier.html:333` | OK |
| I225 | Detalle: barra QR decorativa aria-hidden | `public/cashier.html:333` | OK |
| I226 | Sello: pago confirmado | `public/cashier.html:334` | OK |
| I227 | Sello: duplicado y advertencia | `public/cashier.html:334` | OK |
| I228 | Foco visible global | `public/cashier.html:18` | HALLAZGO (A18) |
| I229 | Objetivos táctiles globales | `public/cashier.html:15` | NO VERIFICADO (CSS mínimo 44 px; ancho/área efectiva sin render) |
| I230 | Movimiento: sello y barra sin animación en reduce | `public/cashier.html:33` | OK |
| I231 | Movimiento: anillo de micrófono estático | `public/cashier.html:33` | OK |
| I232 | Movimiento: pulsación residual de 1 px/scale(.99) | `public/cashier.html:33` | OK |
| I233 | Lector de pantalla real | `public/cashier.html:151` | NO VERIFICADO (sin VoiceOver/TalkBack; solo DOM y roles) |
| I234 | Pleno sol/ruido y teclado móvil | `public/cashier.html:5` | NO VERIFICADO (sin render, sol, ruido, teclado ni safe areas) |
| I235 | Pagador: carga inicial | `public/pay.html:52` | OK |
| I236 | Pagador: primer fetch falla/offline | `public/pay.html:118` | OK |
| I237 | Pagador: reintento periódico a 4 s | `public/pay.html:118` | OK |
| I238 | Pagador: petición suspendida bloquea busy | `public/pay.html:118` | HALLAZGO (A09) |
| I239 | Pagador: reconexión | `public/pay.html:118` | OK |
| I240 | Pagador: offline con datos anteriores | `public/pay.html:103` | HALLAZGO (VIS V06) |
| I241 | Pagador: 404 terminal | `public/pay.html:118` | OK |
| I242 | Pagador: esperando | `public/pay.html:77` | OK |
| I243 | Pagador: paid | `public/pay.html:77` | OK |
| I244 | Pagador: delivered | `public/pay.html:77` | OK |
| I245 | Pagador: expired | `public/pay.html:77` | HALLAZGO (VIS V06) |
| I246 | Pagador: counter | `public/pay.html:77` | OK |
| I247 | Pagador: late | `public/pay.html:77` | HALLAZGO (VIS V06) |
| I248 | Pagador: QR sin imagen | `public/pay.html:110` | OK |
| I249 | Pagador: temporizador role=timer | `public/pay.html:111` | OK |
| I250 | Pagador: barra decorativa | `public/pay.html:111` | OK |
| I251 | Pagador: sello y prefers-reduced-motion | `public/pay.html:111` | OK |
| I252 | Plugin WooCommerce: error al crear | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:195` | OK |
| I253 | Plugin: pago confirmado | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:220` | OK |
| I254 | Plugin: vencido | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:224` | OK |
| I255 | Plugin: monto distinto | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:228` | OK |
| I256 | Plugin: aplicando y refresh | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:232` | HALLAZGO (UX V11) |
| I257 | Plugin: pendiente y refresh | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237` | HALLAZGO (UX V11) |
| I258 | Plugin: error sync/caída | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:95` | HALLAZGO (UX V11) |
| I259 | Plugin: apariencia/roles del tema | `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237` | NO VERIFICADO (tienda/tema sin ejecutar) |
| I260 | Retorno OAuth: foco al entrar con éxito | `public/cashier.html:259` | HALLAZGO (A17) |
| I261 | #loginerr: rol alert y texto arbitrario OAuth no reflejado | `public/cashier.html:253` | OK |
| I262 | Carga inicial: sin spinner ni mensaje alternativo | `public/cashier.html:98` | HALLAZGO (A08) |
| I263 | Botones primarios deshabilitados: gris y texto | `public/cashier.html:46` | OK |
| I264 | Acciones bloqueadas por dudas/catSaving/catStale | `public/cashier.html:500` | OK |
| I265 | Cabecera: Salir y sonido, ancho mínimo de 44 px | `public/cashier.html:84` | NO VERIFICADO (geometría efectiva sin render) |
| I266 | #micCatalogo al detener: sin aviso final de cancelación | `public/cashier.html:887` | HALLAZGO (A16) |
| I267 | Wake Lock: solicitud/retorno a visible/error silencioso | `public/cashier.html:468` | NO VERIFICADO (API/dispositivo real no ejecutados) |
| I268 | Semántica de encabezado principal, main y nav | `public/cashier.html:99` | OK |
| I269 | Zoom permitido y lang es-MX en ambas páginas | `public/cashier.html:2` | OK |
| I270 | Foto/voz: avisos de privacidad y rótulo de reglas/IA | `public/cashier.html:147` | OK |
| I271 | Simulación: rótulos de prueba dependen de chargeMode | `public/cashier.html:478` | HALLAZGO (UX V04) |
| I272 | Texto secundario/avisos operativos de 13.6 px | `public/cashier.html:14` | HALLAZGO (UX V08) |
| I273 | QR sin imagen en caja: pre técnico en vez de recuperación | `public/cashier.html:331` | HALLAZGO (VIS V07) |
| I274 | Selección de otro cobro: #errd/#info antiguos | `public/cashier.html:321` | HALLAZGO (A22) |
| I275 | POST en vuelo: cambiar pestaña y recibir éxito/error | `public/cashier.html:399` | HALLAZGO (A21) |
| I276 | Detener durante Pensando… con respuesta pendiente | `public/cashier.html:817` | HALLAZGO (A23) |
| I277 | Cognito: medidas/contraste/foco/lectura y teclado efectivos | `infra/stack.py:47` | NO VERIFICADO (solo GET de HTML; sin motor de render) |
| I278 | Cognito: texto de usted del proveedor | `infra/stack.py:87` | HALLAZGO (A25) |
| I279 | Nueva venta: reinicio de #ok y #err anteriores | `public/cashier.html:466` | HALLAZGO (A24) |
| I280 | Cognito recuperación: correo etiquetado/type=email | `infra/stack.py:90` | OK |
| I281 | Cognito recuperación: botón Restablecer mi contraseña | `infra/stack.py:90` | NO VERIFICADO (HTML obtenido; envío y progreso no probados) |
| I282 | Cognito recuperación: botón Atrás | `infra/stack.py:90` | NO VERIFICADO (presente en HTML; navegación del proveedor no ejecutada) |
| I283 | Cognito: campos posteriores de código/contraseña nueva | `infra/stack.py:96` | NO VERIFICADO (no se llegó a esa pantalla; campos/errores exactos desconocidos) |
| I284 | Cognito: autofocus, autocompletado y teclado de email | `infra/stack.py:89` | NO VERIFICADO (atributos observados; teclado/foco móvil sin render) |

## Hallazgos adicionales

**Alta:** riesgo de operar con información detenida sin saberlo. **Media:** bloqueo, incertidumbre, recuperación o accesibilidad operativa. **Baja:** orientación/consistencia secundaria. **RÁPIDO** ≤2 h, CSS/microcopy; **MEDIO** ≤1 día, incluye lógica y verificación; **GRANDE** no cabe antes del 15-dic-2026 a las 23:59. Son tamaños individuales; la lista completa no constituye un compromiso de entrega.

**A01 · Media · La entrada puede quedar sin ninguna acción · MEDIO.** `public/cashier.html:105`, `:205`, `:206`, `:896`. Login y aplicación parten ocultos; si falla `/voice.js`, el módulo no ejecuta `show()`. Solo quedan marca y sonido, sin carga, error ni recuperación. Mostrar el acceso por defecto; anunciar «Cargando la caja…» en una región persistente y, si falla el arranque, «No pudimos cargar la caja. Recarga la página» + «Recargar» de 48 px. Añadir `noscript`: «Activa JavaScript para usar la caja». Texto 16 px; error `#a1262b`/`#fde8e8` (6.33:1). Comprobado por orden de ejecución y atributos iniciales; fallo de descarga real NO VERIFICADO.

**A02 · Media · Ir y volver del acceso parece no hacer nada · MEDIO.** `public/cashier.html:243`, `:249`, `:259`, `:262`. No hay estado pendiente ni bloqueo al pedir configuración o intercambiar el código. jsdom: durante `/oauth2/token`, login sigue visible y «Entrar» habilitado; otro intento puede iniciar una nueva operación de acceso. Al salir: «Abriendo el acceso seguro…»; al volver: «Terminando de entrar…». Usar `role=status`, `aria-busy` y una sola operación activa; botones de 48 px deshabilitados mientras corresponda, recuperados ante error. No mostrar otra vez un login accionable durante el intercambio. Al completar, anunciar «Ya entraste a la caja» y aplicar A17.

**A03 · Media · Los errores de acceso/validación no explican la recuperación · MEDIO.** `public/cashier.html:216`, `:220`, `:261`, `:393`, `:725`, `:753`, `:756`. Se colapsan estado incorrecto, código vencido, red y almacenamiento en «No se pudo entrar»; otros errores llegan como `error 429` o frases del servidor. «Agregar» vacío simplemente no responde. Validar HTTP y estructura de `/config` antes de navegar y mapear códigos a mensajes controlados: «Este intento de acceso venció. Toca Entrar para empezar de nuevo»; «No pudimos conectar. Revisa tu conexión y vuelve a entrar»; «El navegador no permite guardar tu sesión. Permite el almacenamiento de este sitio y vuelve a intentar». Para texto vacío: «Escribe qué vas a cobrar o toca un producto», asociado al campo. Para conflicto: «Los productos cambiaron en otra pantalla. Carga la lista nueva y revisa los cambios antes de guardar» + «Cargar lista». Para validación, indicar campo y enfocarlo. Mantener `#loginerr`/`#err` como alertas y texto de 16 px; `#a1262b`/`#fde8e8` (6.33:1). No reflejar `error_description` ni cuerpos arbitrarios del proveedor. Los errores específicos que ya ofrecen alternativa, como micrófono bloqueado, se conservan.

**A04 · Media · Cuenta sin negocio: no hay siguiente paso claro · MEDIO.** `backend/router.py:217`; `public/cashier.html:219`, `:269`. El 403 regresa al login con «tu cuenta no tiene un negocio activo»; «Entrar» puede volver a usar la misma sesión de Cognito y repetirlo. «Usar otra cuenta» solo cierra esa sesión y exige después otro toque en Entrar; aparece incluso en una entrada limpia. Copy: «Tu cuenta no tiene un negocio activo. Usa otra cuenta o pide a quien administra la caja que revise tu acceso». En ese estado, CTA «Entrar con otra cuenta», de 48 px, que complete logout y un nuevo acceso de forma explícita; en entrada limpia, dejarlo como opción secundaria contextual. Nunca ofrecer registro público ni seleccionar un negocio ajeno desde el navegador.

**A05 · Media · Sesión vencida descarta trabajo sin avisarlo · MEDIO.** `infra/stack.py:106`; `public/cashier.html:211`, `:217`, `:893`. A las 12 h el 401 recarga y la siguiente entrada borra el carrito; borradores en memoria también desaparecen. El aviso solo dice «Tu sesión terminó. Entra de nuevo». Añadir «Tu sesión terminó. Se descartó la cuenta que estabas armando y los cambios sin guardar. Entra de nuevo. Si estabas creando un cobro, revisa los recientes antes de repetirlo». Anunciarlo en el login a 16 px y ofrecer «Entrar de nuevo» de 48 px. Una advertencia previa de vencimiento puede permitir cerrar la venta. No restaurar borradores de otra cuenta ni afirmar que el servidor no recibió un POST que estaba en vuelo. El descarte está comprobado en la prueba existente; vencimiento real de 12 h NO VERIFICADO.

**A06 · Media · Cerrar sesión no comunica tránsito ni fallo remoto · MEDIO.** `public/cashier.html:264`, `:269`. Se borra el token antes de esperar `/config`, pero no se ocultan datos ni se detiene voz inmediatamente. Si la consulta tarda, siguen pintados controles de caja; si falla, se recarga sin haber cerrado Cognito. Un posterior Entrar puede reutilizar la cuenta previa. Vaciar la superficie autenticada y detener voz al iniciar; mostrar «Cerrando sesión…». Si el cierre remoto falla: «Saliste de esta caja, pero no pudimos cerrar el acceso guardado. Reintenta el cierre antes de cambiar de persona» + «Reintentar cierre» de 48 px. Distinguir salida local y remota; conservar borrado de token/cart/PKCE y protección al volver con Atrás. No afirmar que Cognito cerró si no se llegó a su salida.

**A07 · Media · La caja no muestra con qué cuenta/negocio se opera · MEDIO.** `public/cashier.html:99`, `:227`; `backend/router.py:209`, `:226`. Después de entrar solo aparecen marca, Salir y sonido: no hay identidad visible. En un teléfono compartido no se puede verificar si el retorno automático de Cognito abrió la caja esperada. Mostrar «Caja: [nombre del negocio]» y una identificación breve de la cuenta, provenientes del servidor autenticado; 16 px, `#ffffff` sobre `#1d1a2f` (16.92:1). Añadir «Cambiar de cuenta» de al menos 44 px. No inferir negocio del correo, no exponer secretos ni convertirlo en un selector multi-comercio. La ausencia está comprobada en HTML y contrato; nombres reales NO VERIFICADOS.

**A08 · Media · La carga inicial autenticada parece una caja vacía lista · MEDIO.** `public/cashier.html:227`, `:364`, `:367`, `:600`, `:896`. jsdom con catálogo suspendido: formulario visible, menú y mensajes vacíos, «Otro monto» habilitado, sin anuncio de carga. Reportes puede decir «Aún no hay cobros» antes de resolver órdenes. Productos no distingue lista pendiente de editor vacío. Separar cargando/listo/vacío/error: «Cargando productos…», «Consultando cobros…», «Cargando tus precios…», `role=status` y `aria-busy` en cada sección. Mantener controles dependientes bloqueados hasta conocer los datos; no declarar vacío antes de recibir una respuesta válida. Una vez vacío de verdad, aplicar **UX V09**. Texto 16 px `#5d5873`/blanco (6.75:1), botón «Reintentar» de 48 px ante fallo.

**A09 · Alta · Una petición suspendida congela la actualización sin señal · MEDIO.** `public/cashier.html:215`, `:242`, `:255`, `:363`, `:372`; `public/pay.html:115`. No hay plazo de cliente. jsdom: un fetch pendiente deja `busy=true`, banner oculto y cobros habilitados; el intervalo sigue disparándose pero `refresh()` retorna. En el pagador también puede quedar «Esperando» sin volver a consultar. Poner plazos explícitos y liberar siempre el bloqueo en `finally`; por ejemplo GET 25 s y operaciones de escritura 35 s, compatibles con Lambda de 28 s (`infra/stack.py:128`). Tras 8 s, anunciar «La respuesta está tardando…»; al agotar plazo: «No pudimos actualizar. Estamos reintentando; lo que ves puede estar desactualizado». Usar aviso 16 px `#8a5a00`/`#fff1d0` (5.29:1). Reintentar lecturas con espera creciente respetando el límite de API. Un timeout de POST **no** demuestra ausencia de cobro: conservar el identificador de intento y consultar antes de repetirlo. No habilitar entrega ni inferir pago por el temporizador local.

**A10 · Media · Todo fallo de consulta se presenta como desconexión · MEDIO.** `public/cashier.html:104`, `:220`, `:372`, `:317`, `:500`. jsdom: un HTTP 429 muestra «Sin conexión con el servidor» aunque el servidor respondió. También ocurre con 403 genérico/500 o error del catálogo. El aviso está al principio del documento, puede quedar fuera de vista al desplazarse y al recuperarse solo desaparece. Diferenciar sin red, servicio no disponible y saturación: «El servicio está ocupado. Reintentaremos en unos segundos» para 429; «No pudimos actualizar la caja. Reintentando» para 5xx. Añadir estado de conexión compacto visible en todas las pestañas, 16 px y sin cubrir contenido; anunciar una vez «Conexión restablecida. Datos actualizados». Conservar bloqueo y última información sin llamarla actual. La precisión del estado de pago ya está cubierta por **VIS V06**.

**A11 · Media · Revisar pago y registrar por caja no cierran el ciclo de feedback · MEDIO.** `public/cashier.html:417`, `:459`. «Revisar pago» solo se atenúa; cuando termina sin cambios no explica el resultado. Registrar efectivo/transferencia sobre un QR mantiene ambos botones activos durante el POST. Mostrar «Revisando pago…» y «Registrando en caja…», bloquear ambas alternativas durante la operación y anunciar su final. Tras una consulta correcta sin confirmación: «Revisión terminada. El servidor aún no confirma este cobro». Tras registrar: «Registrado en efectivo · no verificado» o su variante de transferencia. Error: «No pudimos completar la revisión. Inténtalo de nuevo»; si se perdió una respuesta de registro, consultar el mismo cobro antes de repetir. Botones de 48 px, status de 16 px; no añadir spinner indispensable ni afirmar impago.

**A12 · Media · Reportes deja cifras anteriores sin avisar que está consultando · MEDIO.** `public/cashier.html:432`, `:455`, `:457`. jsdom: Actualizar sigue habilitado y «Total anterior» permanece sin status; `#corteDatos` no tiene región de anuncios. En error, el mensaje reemplaza los datos sin rol ni control de recuperación asociado. Mostrar «Actualizando reporte…» junto a Actualizar, deshabilitarlo mientras consulta y mantener datos marcados «Última actualización: [hora de consulta]». Al terminar, región breve `role=status`: «Reporte actualizado»; al fallar: «No pudimos actualizar el reporte. Conservamos los últimos datos. Toca Reintentar». Botón 48 px y texto 16 px `#5d5873`/blanco (6.75:1). La hora describe la consulta, nunca el momento del pago. Evitar que respuestas antiguas pisen la consulta más reciente.

**A13 · Media · Guardar productos mantiene un éxito viejo y confunde guardar con recargar · MEDIO.** `public/cashier.html:718`, `:723`, `:725`. jsdom: el botón se deshabilita mientras `#estadoCatalogo` sigue diciendo «Guardado.» del intento anterior. Además, PUT exitoso + fallo en `editCatalog()` retorna `false`: la voz dice «No se pudo guardar» aunque los precios sí se guardaron. Antes del PUT limpiar aviso y mostrar «Guardando productos…». Separar resultado de escritura y recarga: «Productos guardados. No pudimos cargar la lista nueva. Reintenta la carga» + «Reintentar carga» de 48 px; bloquear ventas con catálogo desactualizado. La venta que se vacía al guardar es **UX V06**, no otro hallazgo aquí. Texto 16 px en región live; éxito `#0b7a52`/`#e0f5ec` (4.70:1).

**A14 · Media · El éxito del guardado diferido se oculta junto con su panel · MEDIO.** `public/cashier.html:564`, `:583`, `:589`. jsdom: después de guardar, `#catStatus` contiene «Productos guardados.» pero `#catPanel.hidden=true`. No queda constancia visual de que terminó; el anuncio efectivo del lector NO VERIFICADO. Mover el resultado a una región persistente fuera del panel, antes del contenido principal: «Productos guardados. Ya puedes cobrar con los precios nuevos». Texto 16 px, fondo `#e0f5ec`, tinta `#0b7a52` (4.70:1), espacio interior 12 px; `role=status`. Mantenerlo hasta la próxima acción relevante. No convertir este feedback en guardado automático.

**A15 · Media · Silenciar antes de entrar no sobrevive al acceso · MEDIO.** `public/cashier.html:101`, `:212`, `:467`. Sonido se muestra en login; `voiceOn=true` se reinicia con cada documento. Quien lo silencia antes de entrar vuelve a tener avisos al regresar de Cognito, sin indicación del cambio. Persistir solo la preferencia de sonido del dispositivo y restaurarla al iniciar; nombre exacto «Avisos de pago con sonido», `aria-pressed` coherente, ayuda «Activados»/«Silenciados». Mantener objetivo ≥44 × 44 px. Las lecturas necesarias para confirmar por voz son distintas: explicar «Al usar Hablar se leerá el total» y conservar su requisito de terminar correctamente. No silenciar ni cancelar a ciegas una confirmación de voz en curso.

**A16 · Media · Productos usa el anillo del micrófono de otra pestaña · MEDIO.** `public/cashier.html:94`, `:766`, `:770`, `:788`, `:884`. `ring()` siempre cambia `#mic`, mientras Dictar cambios utiliza `#micCatalogo` y la barra de venta está oculta. Este botón cambia a Detener pero no expone `aria-pressed`; al cancelar no deja «Dictado detenido». Si `r.start()` lanza excepción tampoco limpia explícitamente el texto Escuchando antes de resolver. Aplicar estado al control que inició la voz y declarar `aria-pressed=true/false` también en Productos. Acompañar con texto de 16 px «Escuchando cambios…», «Procesando cambios…», «Leyendo cambios…», «Dictado detenido. Los cambios sin guardar siguen aquí». Limpiar estado/timer en toda salida y mostrar error si no pudo iniciar. Anillo estático de 3 px, sin ondas ficticias. Las preguntas sin transcripción ya son **UX V05**.

**A17 · Media · Abrir una superficie existente no lleva el foco al contenido · MEDIO.** `public/cashier.html:234`, `:259`, `:312`, `:356`, `:408`. Crear QR sí enfoca detalle; abrirlo desde Reportes/En espera no. La reconstrucción o esconder Reportes puede dejar el foco en BODY; cambiar pestaña solo hace scroll mientras el foco sigue en la navegación inferior. En jsdom, seleccionar Productos conserva foco en `t-products`. Tras navegar deliberadamente, enfocar su encabezado (`tabindex=-1`) o `#detalle`, con `preventScroll` después de colocar el contenido. Al completar login, enfocar «Nueva venta» o su encabezado de carga. Si desaparece un cobro enfocado, llevar foco al siguiente control estable y anunciar el cambio. Mantener la semántica actual de navegación con `aria-current`; no añadir roles de tabs sin su teclado correspondiente. El foco que se pierde editando productos ya es **UX V07**.

**A18 · Media · Foco de cabecera insuficiente contra su fondo · RÁPIDO.** `public/cashier.html:18`, `:35`, `:84`. El contorno de 3 px `#0b5cd5` contra `#1d1a2f` mide **2.82:1**, por debajo de 3:1 para distinguir ese indicador. Afecta Salir/sonido, aunque sobre blanco da 5.99:1. Cambiar solo `header button:focus-visible` a contorno blanco de 3 px, offset 3 px: **16.92:1** contra tinta. Conservar azul en superficies claras. Contraste calculado; recorte del contorno y foco real a 390 px NO VERIFICADOS.

**A19 · Baja · Volver desde otra app ofrece poca orientación de contexto · MEDIO.** `public/cashier.html:7`, `:224`; `public/pay.html:3`; `backend/router.py:82`. Caja conserva el mismo título para login/Cobrar/Productos/Reportes, no hay favicon servido y pagador no declara theme-color aunque comparte encabezado oscuro. Usar «Entrar · Ya Cayó», «Cobrar · Ya Cayó», «Productos · Ya Cayó», «Reportes · Ya Cayó» y un favicon propio de 32 × 32 px basado en la palomita existente; declarar `theme-color="#1d1a2f"` también en pagador. Incorporar el icono a la lista de estáticos al implementarlo. El tamaño contempla el nuevo estático y su comprobación; títulos y theme-color pueden aplicarse primero como microcopy/metadatos. No usar logos oficiales ni anunciar pagado desde el título sin estado del servidor. La apariencia del selector de apps y barras del navegador NO VERIFICADA.

**A20 · Baja · PKCE corrupto deja el retorno técnico en la dirección · MEDIO.** `public/cashier.html:251`, `:252`. `JSON.parse` ocurre antes de limpiar URL/PKCE. jsdom con PKCE corrupto: aparece el error genérico pero siguen `?code=…&state=…` y el dato corrupto. Capturar el fallo de lectura y ejecutar limpieza en `finally` antes de mostrar recuperación. Copy: «Este intento de acceso ya no sirve. Toca Entrar para empezar de nuevo». Mantener un nuevo acceso explícito y una sola operación; no reutilizar ni registrar el código. No es un bypass de autenticación observado: es una rama de error sin cierre limpio.

**A21 · Media · El resultado de una acción puede terminar en una pestaña oculta · MEDIO.** `public/cashier.html:234`, `:399`, `:403`, `:404`, `:406`, `:753`. Las pestañas siguen disponibles con un POST pendiente; al cambiar a Productos, un éxito/error de cobro sigue escribiendo `#ok/#err` en Cobrar. jsdom reprodujo el éxito con Productos visible, detalle oculto y foco en BODY. El foco/scroll de éxito apunta a detalle oculto. Un fallo de propuesta tardío también queda en `#err` fuera de vista. Mantener una región global `role=status/alert` asociada al intento y a su cobro: «Cobro creado · #42. Ver cobro» o «No pudimos confirmar si se creó el cobro. Revisa los cobros antes de repetirlo». Botón «Ver cobro» de 48 px, texto de 16 px. No robar foco si la persona ya navegó; el CTA abre/enfoca el resultado. Esto trata la creación/errores asíncronos; el pago confirmado fuera de vista ya es **UX V01**.

**A22 · Media · Un aviso de un cobro se hereda al seleccionar otro · MEDIO.** `public/cashier.html:312`, `:321`, `:356`, `:420`, `:463`. Ni `paintDetail()` ni seleccionar orden limpian o asocian `#errd/#info` al ID. jsdom confirmó que «Enlace copiado» y un error del cobro A siguen visibles al abrir B: parece referirse al enlace o pago equivocado. Guardar los mensajes por ID de orden/intento; limpiar al seleccionar otra, y aplicar respuestas pendientes solo a su propia orden. «Enlace del cobro #42 copiado»; «No pudimos revisar el cobro #42. Inténtalo de nuevo». Usar status/error de 16 px y mantener foco. El fallo silencioso al compartir es **UX V10**; esta es la atribución entre cobros.

**A23 · Media · Detener durante Pensando no confirma que se detuvo · MEDIO.** `public/cashier.html:807`, `:816`, `:877`, `:880`. Detener marca `cancelled` y quita el aro, pero mientras se espera `proposeText()` siguen `flowOn=true`, botón «Detener» y «Pensando…» hasta que la red responda. jsdom lo reprodujo y, al liberar la respuesta después de Detener, se agregó un café al ticket. Cambiar inmediatamente a «Voz detenida. Esperando el resultado pendiente…» y deshabilitar otra sesión de voz hasta cerrar/descartar ese resultado; después «Voz detenida. Puedes seguir con los botones». Si se cancela una propuesta sin efectos monetarios, invalidarla por versión para que no cambie el ticket después. Un cobro ya enviado se sigue consultando y nunca se describe como cancelado sin evidencia del servidor. Botón 48 px y status 16 px; coordinación con el plazo A09.

**A24 · Media · Mensajes anteriores no se reinician al cambiar de venta · MEDIO.** `public/cashier.html:384`, `:466`, `:547`. jsdom confirmó que Nueva venta muestra de nuevo `#app` sin limpiar `#err/#ok`; «Registrado en efectivo · no verificado» de la venta anterior o su error puede parecer el resultado de la cuenta actual. Reiniciar mensajes ligados a la venta al abrir una nueva y conservar el resultado anterior en su propio cobro/reporte, identificado por referencia. Para la venta nueva: «Cuenta nueva. Agrega productos o escribe qué vas a cobrar» en status de 16 px, `#5d5873`/blanco (6.75:1). No borrar resultados en vuelo: asociarlos a su intento como en A21. Complementa A22: aquí cambia la cuenta de venta, no la selección de un cobro existente.

**A25 · Baja · Falta continuidad explícita entre caja y acceso administrado · MEDIO.** `infra/stack.py:47`, `:87`, `:113`; `infra/logo.svg:1`; `public/cashier.html:106`. GET público de Cognito: «Inicie sesión en su cuenta» y «¿Ha olvidado su contraseña?», solo icono como logo y alt genérico «Logotipo del formulario»; no aparece el nombre Ya Cayó en el texto del formulario. Conserva colores, español y campos identificados, pero la persona cambia de dominio y registro verbal sin explicación. Antes de salir, añadir «Entrarás al acceso seguro de Ya Cayó. Usa el correo con el que te dieron acceso» a 16 px. Usar un wordmark propio «Ya Cayó» junto a la palomita, SVG de 160 × 48 px, tinta `#1d1a2f` en fondo claro (13.75:1 sobre `#e9e6f2`); sin marcas oficiales. **No prometer cambiar a tuteo desde `login_style()`: AWS no permite modificar esos textos en el editor**, solo su localización. Una pantalla de autenticación propia sería GRANDE por alcance/riesgo y queda fuera de esta entrega. [Documentación oficial del editor de Cognito](https://docs.aws.amazon.com/cognito/latest/developerguide/managed-login-brandingeditor.html).

## Contrastes y controles comprobados

Cálculo propio de luminancia relativa sRGB/WCAG, colores opacos, dos decimales; no medición de sol ni reflejos. AA: texto normal ≥4.5:1; grande ≥3:1; información gráfica/indicador de foco ≥3:1. Inactivos están exentos: el gris deshabilitado no se reporta como fallo AA.

| Uso | Colores | Contraste | Resultado por código |
|---|---|---:|---|
| Texto principal/cabecera | `#1d1a2f` / `#ffffff` | 16.92:1 | OK |
| Texto secundario en tarjeta | `#5d5873` / `#ffffff` | 6.75:1 | OK; tamaño al sol: UX V08 |
| Texto secundario en página | `#5d5873` / `#e9e6f2` | 5.49:1 | OK |
| CTA / login Cognito configurado | blanco / `#d6246e` | 4.84:1 | OK; render Cognito NO VERIFICADO |
| CTA oscuro propuesto previamente | blanco / `#a8174f` | 7.24:1 | OK |
| Espera | `#33308a` / `#e8e6fb` | 8.88:1 | OK |
| Éxito | `#0b7a52` / `#e0f5ec` | 4.70:1 | OK |
| Advertencia | `#8a5a00` / `#fff1d0` | 5.29:1 | OK |
| Error | `#a1262b` / `#fde8e8` | 6.33:1 | OK |
| Foco sobre tarjeta / página | `#0b5cd5` / blanco o `#e9e6f2` | 5.99 / 4.87:1 | OK |
| Foco sobre encabezado | `#0b5cd5` / `#1d1a2f` | 2.82:1 | A18 |
| Foco propuesto de encabezado | blanco / `#1d1a2f` | 16.92:1 | OK |
| Relleno QR / pista | `#d6246e` / `#d3cde6` | 3.15:1 | OK; barra decorativa, timer textual |
| Barras reporte / pista | `#0b7a52`, `#8a5a00` / `#d3cde6` | 3.48 / 3.85:1 | OK; cifras y etiquetas acompañan |
| Botón primario deshabilitado | blanco / `#8c86a6` | 3.46:1 | Exento por inactivo; no confundir con progreso |

Botones base ≥44 px de alto, menú ≥48, navegación 56, cabecera ≥44 × 44 (`public/cashier.html:15`, `:68`, `:77`, `:84`). No se afirma ancho mínimo para todos: el botón «−» solo hereda altura. Medidas efectivas, separación táctil, barras superpuestas y zoom a 390 px: **NO VERIFICADOS**. Conservar `lang=es-MX`, zoom habilitado, roles alert/status, deduplicación de `#estado` y timer sin anuncio cada segundo (`public/cashier.html:324`; `public/pay.html:91`). El anillo es estático; `reduce` elimina sello/transición de barra y botones. Queda la pulsación mínima de 1 px/scale(.99), ya observada al final del informe UX previo; no se vuelve a levantar como hallazgo. Cualquier cambio futuro de movimiento debe ofrecer variante reducida.

## Alcance, evidencia y límites

- **Entrada:** se conserva literalmente el hash solicitado. `git hash-object intent.md` = `b63bd49a85ad23313d74e38f576725d1dd157106`, **no coincide** con `49e037993828113e41fb0d78fb4c300b64f50e03`. No había `entrada.md` para resolver la correspondencia. Base HEAD `982fab348ed4632705b64e6597d9bd7e96993d78`. Modelo: GPT-6; variante/esfuerzo efectivos **NO VERIFICADOS**, no inferidos del rol.
- **Normativa leída:** `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, `intent.md`; secciones Revisión cruzada y Modelo y esfuerzo de `~/.claude/reference/ai-native-workflow.md`, regla de contenido no confiable y skill `web-design-guidelines` con su copia fijada. Revisión de UX, sin implementación, commits ni producción. Fuentes técnicas: `public/cashier.html`, `public/pay.html`, `public/voice.js`, acceso/respuestas en `backend/router.py`, branding/sesión en `infra/stack.py`, `infra/logo.svg`, feedback del plugin PHP y pruebas de caja/pagador/infra. La maqueta no se sirve (`backend/router.py:82`): fuera del alcance A productivo.
- **Método:** inventario enumerado en scratch antes de evaluar; matriz ampliada al separar ramas. Evaluación por código y jsdom; auditorías previas leídas solo al final y coincidencias remitidas a sus IDs. Matriz = inventario íntegro más veredicto, no selección de hallazgos.
- **Producción, solo GET sin sesión:** `/` y `/config`; login administrado y pantalla inicial de olvido de contraseña, sin enviar correo ni formulario, sin usar cookies de una persona ni claves reales. HTML descomprimido de `/` idéntico al local: SHA-256 `32a3ae1016631b6881ce7fe1b554cedc3811cca63331ca3a79155150ee46f3ae`. Se comprobó español y nombres/roles del HTML de correo/contraseña, botón Iniciar sesión, link de olvido, email de recuperación y Atrás. No se guardaron respuestas de acceso ni datos de configuración en el repo. La herramienta web no pudo abrir la instancia; los GET se comprobaron con curl.
- **Render/capturas:** Chrome vía Playwright falló al iniciar, `Target page, context or browser has been closed`, proceso `SIGABRT`. **No hay capturas ni render a 390 px**. jsdom no mide layout, píxeles, viewport visual ni acceso del SO. Foco comprobado es DOM; teclado virtual, scroll real, tamaño táctil efectivo, notch, sol, ruido, zoom 200 %, VoiceOver/TalkBack y favicon en el selector de apps quedan **NO VERIFICADOS**. No se presentan bocetos como capturas reales.
- **Comprobación dinámica local:** HTML real con import de funciones de voz y fetch ficticio exclusivamente a `review.invalid`/respuestas en memoria. Casos: catálogo pendiente; callback PKCE pendiente/corrupto; foco al navegar/editar; 429 y recuperación; petición suspendida; guardado diferido con éxito oculto; Guardar con mensaje anterior; reporte pendiente; clipboard fallido; revisión pendiente; guardar correctamente pero fallar la recarga; resultado de creación en otra pestaña; avisos heredados entre cobros y ventas; Detener durante Pensando y llegada posterior de la propuesta. Sin autenticación real, pagos ni llamadas protegidas a producción. Los resultados verifican DOM/lógica, no el funcionamiento bancario.
- **Pruebas ejecutadas:** `node --test test/cashier.test.js test/cashier-sale.test.js test/pay.test.js`: **27/27**. Incluyen PKCE/state, rechazo de OAuth, 401/403 y limpieza, foco al crear QR, progreso de creación, micrófono y confirmación explícita, estados del pagador. No cubren varias ramas nuevas de feedback señaladas: se reprodujeron en scratch, sin añadir pruebas al repo. `node --test && sh scripts/py-test.sh` completo **NO EJECUTADO**: no se modificó código; este informe no certifica backend/infra ni sustituye esa verificación.
- **Cognito NO VERIFICADO:** credenciales inválidas, primer acceso/cambio temporal, envío y vencimiento de códigos, recuperación completada, sesión de 12 h real, salida remota y reentrada con cookies. Infra solo demuestra configuración/plantillas. No se disparó email ni se manejaron credenciales. El editor no permite cambiar texto del proveedor; la [documentación oficial de branding](https://docs.aws.amazon.com/cognito/latest/developerguide/managed-login-branding.html) confirma ese límite.
- **WooCommerce:** estados y recargas revisados por PHP; sin tienda/tema ejecutados. Apariencia, tamaños táctiles, roles añadidos por el tema y comportamiento completo **NO VERIFICADOS**. Se remiten a **UX V11** los errores de consulta y refresh; no se repite el hallazgo.

Prioridad antes de la entrega: A09 y A08; después A02–A06, A11–A14 y A21–A24, coordinados con las mejoras V ya registradas. A18 puede resolverse como ajuste CSS rápido. Mantener «pagado» exclusivamente con confirmación del servidor; ningún feedback propuesto implica oficialidad de pey/Banxico ni cambia CoDi de método a marca.
