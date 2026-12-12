Revisó: codex · hash de entrada: 49e037993828113e41fb0d78fb4c300b64f50e03

## Matriz de cobertura e inventario

Una fila por elemento o rama; rutas desde la raíz. **OK** significa adecuado en los criterios aplicables comprobables por código/DOM, no certificación física. Se evaluaron jerarquía, actividad/finalización, estados/recuperación, contraste, tacto, teclado/foco, semántica, copy, movimiento, sol y coherencia; geometría y tecnología asistiva real tienen filas NO VERIFICADO propias. Sin campos, acciones o animaciones, esos criterios no aplican. «Previa UX» = `review-ux-designer-codex.md`; «previa visual» = `review-visual-codex.md`: sus Vxx son espacios distintos. Esas referencias conservan el hallazgo anterior sin duplicarlo abajo.

| ID | Elemento / estado | Archivo:línea | Veredicto |
|---|---|---|---|
| I001 | Pagador · Idioma es-MX; viewport con zoom | public/pay.html:2 | OK · semántica declarada |
| I002 | Pagador · Título inicial y título dinámico por estado | public/pay.html:6 | OK · cambia con setStatus |
| I003 | Pagador · Cabecera Ya Cayó y palomita decorativa | public/pay.html:51 | OK · marca propia, icono oculto a AT |
| I004 | Pagador · Carga inicial y tarjeta oculta | public/pay.html:52 | HALLAZGO(C01) |
| I005 | Pagador · Encabezado Vas a pagar / Pagaste / Cobro en caja | public/pay.html:55 | OK · depende del estado recibido |
| I006 | Pagador · Monto en MXN y cifras tabulares | public/pay.html:56 | OK · importe recibido del servidor |
| I007 | Pagador · Titular y concepto, incluido texto largo | public/pay.html:57 | HALLAZGO(previa visual V03; UX V08) |
| I008 | Pagador · QR 240 px, blanco, alt y ocultación | public/pay.html:24 | OK · CSS; escaneo físico NO VERIFICADO |
| I009 | Pagador · QR en data URL o base64 sin prefijo | public/pay.html:105 | OK · ambas ramas contempladas |
| I010 | Pagador · QR ausente: mensaje de ayuda | public/pay.html:110 | HALLAZGO(C04) |
| I011 | Pagador · Imagen presente pero falla su decodificación | public/pay.html:106 | HALLAZGO(C04) |
| I012 | Pagador · Temporizador, role timer y nombre accesible | public/pay.html:59 | OK · no usa live cada segundo |
| I013 | Pagador · Cuenta regresiva positiva MM:SS | public/pay.html:112 | OK · formato y cifras tabulares |
| I014 | Pagador · Cuenta llega a cero con estado aún pending | public/pay.html:107 | HALLAZGO(C02) |
| I015 | Pagador · Barra de vigencia y transición de 1 s | public/pay.html:26 | HALLAZGO(C07) |
| I016 | Pagador · Barra con vigencia mayor a 360 s | public/pay.html:111 | HALLAZGO(C07) |
| I017 | Pagador · Ayuda: otro celular / único celular / confirmación sola | public/pay.html:61 | HALLAZGO(previa UX V03, V12) |
| I018 | Pagador · Desplegable CoDi abierto/cerrado, summary ≥44 px | public/pay.html:63 | OK · control nativo, foco visible |
| I019 | Pagador · Guía paso 1: buscar CoDi en banco | public/pay.html:66 | OK · método, ilustración decorativa |
| I020 | Pagador · Guía paso 2: activar según banco | public/pay.html:67 | OK · reconoce variación por banco |
| I021 | Pagador · Guía paso 3: volver y escanear | public/pay.html:68 | HALLAZGO(previa UX V03) |
| I022 | Pagador · Enlace externo a CoDi, nueva pestaña | public/pay.html:70 | HALLAZGO(C08) |
| I023 | Pagador · Espera normal, texto preventivo de captura | public/pay.html:78 | OK · estado textual y role status |
| I024 | Pagador · Pago confirmado y acción mostrar en caja | public/pay.html:79 | HALLAZGO(C05; previa visual V03 para referencia) |
| I025 | Pagador · Entregado: confirmado y cerrar pantalla | public/pay.html:80 | OK · estado recibido, no acción de entrega |
| I026 | Pagador · Vencido, QR oculto, pedir otro cobro | public/pay.html:81 | HALLAZGO(C05; previa visual V06) |
| I027 | Pagador · Registrado en caja, no pagar y devolución | public/pay.html:82 | OK · distingue registro de pago CoDi |
| I028 | Pagador · Pago tardío y resolución manual | public/pay.html:83 | HALLAZGO(C05) |
| I029 | Pagador · Token inexistente/404: tarjeta oculta, pedir enlace | public/pay.html:84 | HALLAZGO(C05 para tienda) |
| I030 | Pagador · Primer fallo de red, sin datos previos | public/pay.html:85 | HALLAZGO(C03) |
| I031 | Pagador · Fallo de red tras espera: aviso y QR retenido | public/pay.html:103 | HALLAZGO(C02, C03) |
| I032 | Pagador · Fallo de red tras vencido/tardío/registro en caja | public/pay.html:103 | HALLAZGO(C06) |
| I033 | Pagador · Fallo de red tras pago confirmado/entregado | public/pay.html:103 | OK · no revoca confirmación ya recibida |
| I034 | Pagador · HTTP 429 y HTTP 5xx | public/pay.html:118 | HALLAZGO(C03) |
| I035 | Pagador · HTTP 401/403 inesperado en endpoint público | public/pay.html:118 | HALLAZGO(C03) |
| I036 | Pagador · JSON inválido o conexión rechazada | public/pay.html:118 | HALLAZGO(C03) |
| I037 | Pagador · Petición que no resuelve, busy=true | public/pay.html:117 | HALLAZGO(C01) |
| I038 | Pagador · Reintento de consulta cada 4 s, sin solaparse | public/pay.html:121 | OK · serializa mientras petición termina |
| I039 | Pagador · 404 detiene consultas sucesivas | public/pay.html:118 | OK · terminal; busy queda true sin efecto visible |
| I040 | Pagador · Recuperación automática tras fallo | public/pay.html:119 | OK · vuelve a espera con datos recibidos |
| I041 | Pagador · Deduplicación del aviso aria-live | public/pay.html:91 | OK · no relee estado idéntico cada segundo |
| I042 | Pagador · Sello de éxito, animación y reducción de movimiento | public/pay.html:109 | OK · animación desactivada con preferencia |
| I043 | Pagador · Foco visible de summary y enlace; orden DOM | public/pay.html:17 | OK · azul #0b5cd5/blanco 5.99:1 |
| I044 | Pagador · Colores de texto y estados | public/pay.html:7 | OK · mediciones AA en tabla inferior |
| I045 | Pagador · Ayuda operativa y beneficiario a 13.6 px | public/pay.html:13 | HALLAZGO(previa UX V08) |
| I046 | Pagador · Diseño a 390 px, zoom 200%, titular largo | public/pay.html:35 | NO VERIFICADO(render abortó; jsdom no calcula layout) |
| I047 | Pagador · Anuncios reales con VoiceOver/TalkBack | public/pay.html:52 | NO VERIFICADO(solo roles/DOM inspeccionados) |
| I048 | Pagador · Escaneo real, brillo y legibilidad al sol | public/pay.html:24 | NO VERIFICADO(sin equipo ni pago) |
| I049 | Pagador · Estilos button, disabled y active sin botones instanciados | public/pay.html:14 | OK · no existe acción deshabilitada visible en esta página |
| I050 | Maqueta · Idioma, zoom y título de maqueta | public/mockup.html:2 | OK · explícito |
| I051 | Maqueta · Nombre y lema cobra con certeza | public/mockup.html:72 | OK · marca propia |
| I052 | Maqueta · Rótulo maqueta / nada real / caja ficticia | public/mockup.html:73 | OK · simulación explícita |
| I053 | Maqueta · Pestaña Caja seleccionada y panel asociado | public/mockup.html:77 | HALLAZGO(C09) |
| I054 | Maqueta · Pestaña Pagador y panel oculto/visible | public/mockup.html:78 | HALLAZGO(C09) |
| I055 | Maqueta · Pestaña Métricas y panel oculto/visible | public/mockup.html:79 | HALLAZGO(C09) |
| I056 | Maqueta · Selector de estados y etiqueta visible | public/mockup.html:85 | HALLAZGO(C10) |
| I057 | Maqueta · Opción Esperando confirmación | public/mockup.html:86 | OK · cambia ambos estados en DOM |
| I058 | Maqueta · Opción Pagado confirmado por servidor | public/mockup.html:87 | OK · simulación rotulada |
| I059 | Maqueta · Opción Entregado | public/mockup.html:88 | OK · entrega bloqueada, recibo visible |
| I060 | Maqueta · Opción QR vencido | public/mockup.html:89 | OK · caso preparado rotulado en nota |
| I061 | Maqueta · Opción Pago tardío | public/mockup.html:90 | HALLAZGO(C11) |
| I062 | Maqueta · Opción Posible duplicado | public/mockup.html:91 | OK · conserva una entrega y excepción |
| I063 | Maqueta · Opción Consulta fallida | public/mockup.html:92 | HALLAZGO(C12) |
| I064 | Maqueta · Fieldset y leyenda Nuevo cobro | public/mockup.html:99 | OK · agrupación y labels nativos |
| I065 | Maqueta · Campo Concepto del ticket, valor editable | public/mockup.html:101 | HALLAZGO(C12) |
| I066 | Maqueta · Campo Precio, inputmode decimal, límite en etiqueta | public/mockup.html:102 | HALLAZGO(C12) |
| I067 | Maqueta · Bloque recomendación y rótulo no verificado | public/mockup.html:103 | OK · supuesto explícito, no descuento aplicado |
| I068 | Maqueta · Comisión evitada $0.03 al 3%, supuesto configurable | public/mockup.html:105 | OK · rotulado, no dato real |
| I069 | Maqueta · Bono hasta $0.03 y decisión del vendedor | public/mockup.html:106 | OK · no promete automatismo |
| I070 | Maqueta · Botón Cobrar con CoDi $1.00 | public/mockup.html:109 | HALLAZGO(C12) |
| I071 | Maqueta · Botón Tarjeta o efectivo $1.00 | public/mockup.html:110 | HALLAZGO(C12) |
| I072 | Maqueta · Aviso solo registro, máximo vivos, PIN de demo | public/mockup.html:111 | HALLAZGO(C12 por control inerte) |
| I073 | Maqueta · Estado de caja vivo con texto/icono | public/mockup.html:115 | OK · role status, icono aria-hidden |
| I074 | Maqueta · QR de caja decorativo y nombre accesible | public/mockup.html:117 | OK · anuncia no real |
| I075 | Maqueta · Cuenta fija de caja y detalle transacciones | public/mockup.html:118 | HALLAZGO(C12) |
| I076 | Maqueta · Entregar habilitado solo en pagada | public/mockup.html:122 | HALLAZGO(C12 por acción sin resultado) |
| I077 | Maqueta · Botón Reconciliar ahora | public/mockup.html:123 | HALLAZGO(C12) |
| I078 | Maqueta · Voz activada/silenciada y aria-pressed | public/mockup.html:124 | HALLAZGO(C12) |
| I079 | Maqueta · Notas dinámicas por cada estado | public/mockup.html:126 | OK · datos de simulación; copy pagador en C11 |
| I080 | Maqueta · Tabla Cobros del día y encabezados | public/mockup.html:131 | OK · tabla de datos; geometría NO VERIFICADA |
| I081 | Maqueta · Fila 42: estado dinámico | public/mockup.html:134 | OK · refleja selector |
| I082 | Maqueta · Fila 41: entregado con CoDi | public/mockup.html:135 | OK · dato ficticio rotulado globalmente |
| I083 | Maqueta · Fila 40: tarjeta/efectivo registrado | public/mockup.html:136 | OK · distingue registro de confirmación |
| I084 | Maqueta · Aviso devolución manual | public/mockup.html:139 | OK · no promete reembolso API |
| I085 | Maqueta · Pagador: Vas a pagar invariable | public/mockup.html:146 | HALLAZGO(C11) |
| I086 | Maqueta · Pagador: titular real placeholder | public/mockup.html:148 | OK · ejemplo explícito, no identidad falsa real |
| I087 | Maqueta · Pagador: concepto de ejemplo | public/mockup.html:149 | OK · conserva mismo ticket |
| I088 | Maqueta · Pagador: total de lista $1 MXN | public/mockup.html:151 | OK · ejemplo, no modifica servidor |
| I089 | Maqueta · Pagador: QR atenuado tras éxito/expiración | public/mockup.html:154 | HALLAZGO(C11) |
| I090 | Maqueta · Pagador: temporizador 05:42 / 00:00 / raya | public/mockup.html:155 | OK · refleja estado seleccionado, tiempo ficticio |
| I091 | Maqueta · Pagador: instrucciones siempre escanear y pagar | public/mockup.html:156 | HALLAZGO(C11; previa UX V03) |
| I092 | Maqueta · Guía CoDi: abrir/cerrar summary | public/mockup.html:159 | HALLAZGO(C10) |
| I093 | Maqueta · Guía paso 1 e ilustración placeholder | public/mockup.html:161 | OK · decorativo oculto a AT |
| I094 | Maqueta · Guía paso 2 de activación bancaria | public/mockup.html:162 | OK · indica variaciones |
| I095 | Maqueta · Guía paso 3 de escaneo | public/mockup.html:163 | HALLAZGO(previa UX V03) |
| I096 | Maqueta · Guía oficial pendiente, texto sin enlace | public/mockup.html:165 | HALLAZGO(C13) |
| I097 | Maqueta · Estado del pagador reutiliza mensajes de caja | public/mockup.html:167 | HALLAZGO(C11) |
| I098 | Maqueta · Recibo oculto en espera, visible pagado/entregado/duplicado | public/mockup.html:168 | OK · referencia explícitamente de ejemplo |
| I099 | Maqueta · Métrica Tiempo de cobro 0:23 | public/mockup.html:179 | OK · ejemplo rotulado |
| I100 | Maqueta · Métrica Latencia 2.1 s | public/mockup.html:180 | OK · ejemplo rotulado |
| I101 | Maqueta · Métrica Clics 3 | public/mockup.html:181 | OK · ejemplo rotulado |
| I102 | Maqueta · Métrica Cambios de app 0, referidos a caja | public/mockup.html:182 | OK · alcance de caja explícito |
| I103 | Maqueta · Métrica Entregas por orden 1 | public/mockup.html:183 | OK · ejemplo rotulado |
| I104 | Maqueta · Métrica Aceptación 2 de 3 | public/mockup.html:184 | OK · denominador y criterio visibles |
| I105 | Maqueta · Métrica Comisión evitada $0.06 | public/mockup.html:185 | OK · estimación no medida explícita |
| I106 | Maqueta · Antes simulado n=3 | public/mockup.html:187 | OK · simulación explícita |
| I107 | Maqueta · Antes Tiempo 1:40 | public/mockup.html:189 | OK · ejemplo, no experimento real |
| I108 | Maqueta · Antes Clics 9 | public/mockup.html:190 | OK · ejemplo |
| I109 | Maqueta · Antes Cambios de app 4 | public/mockup.html:191 | OK · ejemplo |
| I110 | Maqueta · Antes Prueba de pago: captura | public/mockup.html:192 | OK · no verificable explicitado |
| I111 | Maqueta · Nota futuro reemplazo por cronometrajes | public/mockup.html:194 | OK · no afirma que estos valores fueron medidos |
| I112 | Maqueta · Foco amarillo en botones, campos y select | public/mockup.html:34 | HALLAZGO(C10) |
| I113 | Maqueta · Bordes de input/controles secundarios | public/mockup.html:30 | HALLAZGO(C10) |
| I114 | Maqueta · Deshabilitado Entregar y su explicación en nota | public/mockup.html:33 | OK · disabled nativo más explicación |
| I115 | Maqueta · Paleta azul/gris frente a caja/pagador rosa | public/mockup.html:8 | OK · maqueta separada; no requiere rediseño |
| I116 | Maqueta · Movimiento: no animaciones ni transiciones propias | public/mockup.html:68 | OK · no necesita excepción reduced-motion |
| I117 | Maqueta · Grilla, tablas y métricas a 390 px / 200% | public/mockup.html:25 | NO VERIFICADO(sin motor de render) |
| I118 | Tienda · Nombre del método y descripción administrativa | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:166 | OK · Ya Cayó como producto, CoDi como método |
| I119 | Tienda · Ajuste Activar checkbox, desactivado por defecto | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:177 | OK · label declarado; apariencia del tema NO VERIFICADA |
| I120 | Tienda · Ajuste Título y nombre mostrado en checkout | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:178 | HALLAZGO(previa visual V10) |
| I121 | Tienda · Campo URL del backend y ayuda HTTPS | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:179 | HALLAZGO(C14) |
| I122 | Tienda · Campo Secreto password y ayuda técnica | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:180 | HALLAZGO(C14; no se leyó valor alguno) |
| I123 | Tienda · Guardar ajustes mediante process_admin_options | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:172 | HALLAZGO(C14) |
| I124 | Tienda · Método oculto al desactivar, sin HTTPS o sin secreto | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:184 | HALLAZGO(C14) |
| I125 | Tienda · Método oculto para moneda distinta de MXN | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:185 | HALLAZGO(C14) |
| I126 | Tienda · Checkout de bloques sin integración | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:162 | HALLAZGO(C14) |
| I127 | Tienda · Checkout clásico sin campos adicionales | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:168 | OK · no pide datos bancarios al comprador |
| I128 | Tienda · Enviar pedido mientras backend crea cobro (hasta 25 s) | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:189 | NO VERIFICADO(bloqueo/feedback lo aporta WooCommerce no ejecutado) |
| I129 | Tienda · Error genérico al crear cobro y reintentar | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:195 | OK · aviso con siguiente paso, esc_html |
| I130 | Tienda · Aviso con error backend literal | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:195 | HALLAZGO(C15) |
| I131 | Tienda · Creación exitosa: guardar enlace y volver a gracias | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:199 | OK · no marca pago por redirect |
| I132 | Tienda · Reenvío de pedido previamente pagado | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:201 | OK · vuelve a sincronización del servidor |
| I133 | Tienda · Gracias: Pago confirmado | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:220 | OK · depende de sincronización/registro persistido |
| I134 | Tienda · Gracias: venció sin pago, volver a pagar desde cuenta | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:224 | HALLAZGO(C16) |
| I135 | Tienda · Gracias: total cambiado después del pago | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:228 | HALLAZGO(C17) |
| I136 | Tienda · Gracias: pago recibido, aplicando confirmación | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:232 | HALLAZGO(previa UX V11 por recarga/foco) |
| I137 | Tienda · Gracias: pendiente, botón pagar y nueva pestaña | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237 | HALLAZGO(previa visual V10; UX V12) |
| I138 | Tienda · Gracias: consulta fallida o respuesta no coincidente | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:95 | HALLAZGO(previa UX V11) |
| I139 | Tienda · Gracias: enlace de pago ausente en metadatos | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237 | HALLAZGO(C18) |
| I140 | Tienda · Refresh cada 10 s, sin roles/live en HTML emitido | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:239 | HALLAZGO(previa UX V11) |
| I141 | Tienda · Gracias: pago tardío mapeado a expired | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:223 | HALLAZGO(C16) |
| I142 | Tienda · Pedido cerrado: recuperación por cron horario | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:242 | NO VERIFICADO(WP-Cron real y correos no ejecutados) |
| I143 | Tienda · Correos/notas por payment_complete de WooCommerce | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:145 | NO VERIFICADO(plantillas y configuración de tienda ausentes) |
| I144 | Tienda · Correos/avisos propios adicionales del plugin | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:260 | OK · no existen hooks/plantillas de correo propios en el alcance |
| I145 | Tienda · Botón, enlaces, contraste, teclado y lector con tema real | wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237 | NO VERIFICADO(sin WordPress/tema renderizado) |
| I146 | Errores de tienda · Consulta pey fallida al renovar cobro | backend/store.py:63 | HALLAZGO(C15) |
| I147 | Errores de tienda · Pedido ya pagado con otro total | backend/store.py:66 | HALLAZGO(C15) |
| I148 | Errores de tienda · Cobro vivo con otro total, esperar vencimiento | backend/store.py:83 | HALLAZGO(C15) |
| I149 | Errores de tienda · Máximo de 3 cobros vivos | backend/store.py:95 | HALLAZGO(C15) |
| I150 | Errores de tienda · Creación en curso, reintenta en segundos | backend/store.py:97 | OK · acción explícita aunque léxico mejorable en C15 |
| I151 | Errores de tienda · Sin cobro para ese pedido | backend/store.py:108 | HALLAZGO(previa UX V11) |
| I152 | Errores de tienda · Tienda no configurada: 404 sin cuerpo | backend/store.py:116 | HALLAZGO(previa UX V11; C14 para admin) |
| I153 | Errores de tienda · Firma inválida: 401 | backend/store.py:119 | HALLAZGO(C15) |
| I154 | Errores de tienda · Parámetros/importe/moneda inválidos: 400 | backend/store.py:123 | HALLAZGO(C15) |
| I155 | Errores de tienda · Operación desconocida: 400 | backend/store.py:128 | HALLAZGO(C15) |
| I156 | Errores de tienda · Pago tardío/importe inválido/duplicado en salida pública tienda | backend/store.py:35 | HALLAZGO(C16; UX de duplicado NO VERIFICADA sin tienda) |
| I157 | Router · Ruta /pay/token válida sirve shell sin sesión | backend/router.py:82 | OK · GET público 200 comprobado |
| I158 | Router · Token sintácticamente válido pero inexistente | backend/router.py:197 | OK · 404 API, manejado por pagador |
| I159 | Router · Ruta /pay/ mal formada o token fuera de patrón | backend/router.py:47 | HALLAZGO(C19) |
| I160 | Router · Ruta desconocida: 404 vacío | backend/router.py:203 | HALLAZGO(C19) |
| I161 | Router · /mockup.html no se sirve en AWS | backend/router.py:52 | OK · alcance local de maqueta declarado |
| I162 | Router · Comercio público desconocido: 404 sin cuerpo | backend/router.py:187 | OK · shell pagador trata 404 como enlace inválido |
| I163 | Router · API privada sin sesión: 401 inicia sesión | backend/router.py:208 | OK · respuesta API; acceso de caja fuera de alcance C |
| I164 | Router · API privada negocio inactivo: 403 | backend/router.py:217 | OK · respuesta API; pantalla de acceso fuera de alcance C |
| I165 | Router · Orden privada inexistente: 404 no existe | backend/router.py:287 | OK · API, no página HTML del pagador |
| I166 | Router · API/ruta no manejada: 404 vacío | backend/router.py:304 | OK · API; no debe recibir página HTML |
| I167 | Router · 413 petición demasiado grande, cuerpo vacío | backend/router.py:382 | OK · API sin formulario público de este alcance |
| I168 | Router · 400 JSON inválido | backend/router.py:384 | OK · API; traducción tienda en C15 |
| I169 | Router · 502 error al hablar con pey | backend/router.py:387 | HALLAZGO(C03 para pagador; C15 para tienda) |
| I170 | Pagador · pago de importe/moneda incorrectos oculto por contrato público | backend/router.py:136; backend/core.py:324 | HALLAZGO(C20) |
| I171 | Pagador · segundo pago duplicado tras confirmado/entregado | backend/router.py:136; backend/core.py:380 | HALLAZGO(C20) |
| I172 | Pagador · pago extra tras registro en caja | backend/router.py:134; public/pay.html:82 | OK · no pagar y gestionar devolución; sin inferir pago CoDi válido |

## Hallazgos nuevos

Las estimaciones son por hallazgo, no una promesa de completar el conjunto. **RÁPIDO** ≤2 h, CSS/microcopy; **MEDIO** ≤1 día, lógica/estados o validación; **GRANDE** no cabe antes del 15-dic-2026 23:59. Alta = riesgo de repetir pago o perder recuperación; Media = impide entender/operar; Baja = fricción secundaria, especialmente en maqueta no publicada.

**C01 · Media · Consulta colgada sin salida · MEDIO.** `public/pay.html:115`, `:117`, `:118`, `:121`. Si `fetch` no resuelve, `busy` queda activo y todos los ticks siguientes retornan: «Cargando…» indefinido, o datos antiguos sin aviso. Reproducido en jsdom: tras dos ticks, una sola consulta y ningún cambio. Añadir timeout local de 15 s con aborto y liberación en `finally`; a los 8 s, «Está tardando más de lo esperado. Seguimos consultando tu pago»; al timeout, «No pudimos consultar el pago. Reintentaremos. Si ya pagaste, no vuelvas a pagar». Botón «Reintentar consulta» de 48 px, sin crear otro cobro. Solo respuesta del servidor puede confirmar pago.

**C02 · Alta · QR utilizable con reloj en cero · MEDIO.** `public/pay.html:102`, `:105`, `:107`, `:112`. Con última respuesta pending y reloj local posterior a `expiresAt`, el QR y «Escanea» continúan visibles, incluso al perder la red. Reproducido: «Esperando tu pago», QR visible, «Vence en 00:00». Al agotarse el tiempo local, ocultar la instrucción de pagar y el QR; mostrar «El tiempo del QR terminó. Estamos consultando el estado. Si ya pagaste, no vuelvas a pagar». Conservar consultas y el estado financiero del servidor; el reloj local solo suspende la invitación a pagar. Texto 16 px; aviso `#8a5a00` sobre `#fff1d0` **5.29:1**.

**C03 · Media · Fallos distintos parecen falta de internet · MEDIO.** `public/pay.html:85`, `:103`, `:118`. Un 429, 502, 401 inesperado y JSON ilegible acaban en «Revisa tu conexión». En esos casos internet puede funcionar; la recuperación propuesta no ayuda. Separar red («Revisa tu conexión. Reintentaremos»), servicio («No pudimos consultar el pago. Reintentaremos en unos segundos») y acceso inesperado («No pudimos abrir la consulta de este enlace. Pide ayuda al negocio»); añadir siempre «Si ya pagaste, no vuelvas a pagar». Respetar `Retry-After` en 429 y limitar reintentos con espera creciente hasta 30 s. Mantener consulta pública sin pedir inicio de sesión al pagador. Coincide parcialmente con **visual V06**, pero aquí se comprobaron las ramas HTTP omitidas.

**C04 · Alta · QR ausente invita a crear otro cobro vivo · MEDIO.** `public/pay.html:105`, `:106`, `:110`. Sin `qrImage`, el titular ve «Pide un cobro nuevo», aunque la orden continúa pendiente y viva. Si la imagen tiene datos pero no se decodifica, ni siquiera aparece ese error: falta `onerror`. Sustituir por «No pudimos mostrar el QR de este cobro. Pide al negocio que revise el mismo cobro. Si ya pagaste, no vuelvas a pagar» y botón «Volver a cargar QR» de 48 px que consulte **el mismo token**. Usar el mismo tratamiento al fallar la imagen. No regenerar otra orden automáticamente. Esto amplía lo omitido en **visual V07**, que se centró en caja y dio por resuelta la recuperación del pagador.

**C05 · Media · El pagador remoto recibe instrucciones de mostrador · MEDIO.** `public/pay.html:79`, `:81`, `:83`, `:84`; `backend/store.py:39`; `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:237`. El enlace de tienda abre el mismo pagador: tras pagar pide «Muestra esta pantalla en caja»; un enlace inválido pide otro «en caja»; tardío manda resolverlo allí. No existe caja física para ese comprador. Añadir contexto de canal emitido por servidor: tienda «Pago confirmado. Vuelve a la pestaña de la tienda para ver tu pedido»; error «Pide a la tienda un enlace válido»; tardío «Recibimos un pago fuera de tiempo. Contacta a la tienda y no vuelvas a pagar». Mostrador conserva sus instrucciones. Enlace de retorno validado por servidor, si se ofrece, objetivo de 48 px; no confiar en un return URL arbitrario. **UX V12** cubre el otro celular; este hallazgo es sobre acciones después del estado.

**C06 · Media · Desconexión invisible durante excepciones · MEDIO.** `public/pay.html:98`, `:103`. Solo la espera incorpora `failed`: tras vencido, tardío o registro en caja no cambia ningún texto cuando dejan de responder las consultas. La persona no sabe si sigue revisándose un pago cercano al vencimiento. Añadir aviso separado `role="status"`: «No pudimos actualizar el estado. Última consulta: 14:32. Reintentando». Hora = última respuesta recibida, rotulada como consulta, no hora de pago. Mantener el estado conocido, sin borrar confirmaciones previas. Texto 16 px; fondo de advertencia y contraste **5.29:1**. jsdom comprobó ausencia del aviso en esas ramas.

**C07 · Baja · Barra representa seis minutos fijos, no la duración del cobro · MEDIO.** `public/pay.html:26`, `:111`; `backend/router.py:136`. `resto / 3.6` supone siempre 360 s; un cobro más largo queda lleno hasta sus últimos seis minutos. Pedir al servidor duración o inicio del cobro y calcular resto/duración; conservar `aria-hidden` porque el timer ya informa el tiempo. Si no se dispone del dato, quitar la barra y conservar «Vence en MM:SS». Mantener altura de 6 px y reducción de movimiento existente. No es indicador de progreso del pago. El contraste actual del acento contra su pista es **3.15:1**, suficiente para el gráfico; el defecto es el significado.

**C08 · Baja · Ayuda externa cambia de pestaña sin avisar · RÁPIDO.** `public/pay.html:70`. El enlace «sitio de CoDi» usa `target="_blank"` sin indicación. En celular se pierde contexto de dónde queda el cobro. Copy exacto «Más información en el sitio de CoDi (abre otra pestaña)». Dar al enlace un bloque con `min-height:44px`, padding vertical 10 px y texto 16 px; foco azul existente **5.99:1** sobre blanco. `rel` ya es correcto. La validez del contenido bancario enlazado no se verificó.

**C09 · Media · Pestañas de maqueta sin interacción de teclado de tabs · MEDIO.** `public/mockup.html:76`, `:234`. Los tres `role="tab"` quedan con `tabIndex=0`; no hay flechas, Home/End ni gestión del foco. jsdom confirma tres paradas de tabulación incluso con un panel seleccionado. Implementar roving tabindex (seleccionada 0; otras −1), flechas izquierda/derecha y Home/End; Enter/Espacio activa y cambia `aria-selected`. Conservar relaciones tab/tabpanel. Alternativa de menor alcance: botones nativos de navegación sin prometer el patrón tabs. Altura mínima 48 px y foco `#0b5cd5` de 3 px.

**C10 · Media · Maqueta: foco y contornos insuficientes, objetivos pequeños · RÁPIDO.** `public/mockup.html:16`, `:23`, `:30`, `:32`, `:34`, `:159`. El foco `#f5a623` sobre blanco da **2.03:1** (<3:1); borde `#9aa3af`/blanco **2.55:1** en campos y secundarios. El CSS no impone 44 px a pestañas, selector, campos, secundarios ni summary (algunos quedan aproximadamente entre 33 y 41 px por tipografía/padding; render NO VERIFICADO). Usar borde `#5b6470` (**6.00:1**), foco `#0b5cd5` de 3 px (**5.99:1**) y `min-height:48px` en esos controles; separación 8 px. No cambiar bordes decorativos de tarjetas por esta razón.

**C11 · Media · Maqueta pagador habla como cajero y sigue invitando a pagar · MEDIO.** `public/mockup.html:146`, `:156`, `:200`, `:221`, `:224`. En Pagado muestra «Puedes entregar»; en Tardío «Decide a mano y registra la devolución»; en Vencido «Crea un cobro nuevo». Encabezado «Vas a pagar» e instrucción de escanear permanecen en todos; el QR solo baja a opacidad .25. Separar textos por audiencia y ocultar QR/ayuda al salir de espera: pagado «Pago confirmado. Puedes mostrar esta pantalla»; tardío «Recibimos tu pago fuera de tiempo. Pide ayuda al negocio; no vuelvas a pagar»; vencido «QR vencido. Si ya pagaste, pide que revisen el cobro». Mantener el rótulo MAQUETA. Comprobadas las siete variantes en jsdom; no invertir en igualar su paleta con producción.

**C12 · Baja · Maqueta promete acciones y actividad que no ejecuta · RÁPIDO.** `public/mockup.html:101`, `:109`, `:110`, `:118`, `:122`, `:123`, `:124`, `:206`, `:233`. Editar importe no cambia el total; Cobrar, Entregar y Reconciliar no tienen handlers; Voz cambia su texto pero no habla; «reintentando cada 5 s» y reloj fijo simulan actividad no existente. El rótulo global evita confundirla con dinero real, pero no explica qué se puede probar. Añadir «Solo funcionan las pestañas y el selector de estados. Los demás controles son ilustrativos» antes del selector. Botones inertes deshabilitados y nota «Control ilustrativo»; voz «Voz simulada»; reloj «Tiempo de ejemplo: 05:42»; fallo «Consulta fallida de ejemplo; aquí no se ejecutan reintentos». Sin montar una segunda implementación del producto.

**C13 · Baja · Guía de maqueta ofrece un enlace que es placeholder · RÁPIDO.** `public/mockup.html:165`. «Guía oficial: [enlace… pendiente]» parece una tarea editorial sin terminar. Reemplazar por «Guía ilustrativa; consulta las instrucciones de tu banco» o reutilizar, una vez verificado, el enlace informativo del pagador con aviso de pestaña nueva. No usar «oficial» para calificar a Ya Cayó. Texto secundario ≥14 px, `#5b6470` sobre blanco **6.00:1**.

**C14 · Media · Configuración de tienda desaparece sin diagnóstico · MEDIO.** `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:175`, `:184`; `wordpress/README.md:16`. La disponibilidad exige MXN, HTTPS y secreto; no hay aviso propio de qué falta ni verificación de formato al guardar estos campos. Checkout Blocks tampoco muestra la pasarela. Administrador ve campos pero no una lista accionable de requisitos, y el comprador no debería diagnosticar la integración. Añadir avisos solo en administración: «Ya Cayó no está disponible: configura la tienda en MXN», «Escribe una URL HTTPS válida», «Falta el secreto de la tienda» y «Usa el checkout clásico para ofrecer Ya Cayó». Describir también «En esta instancia, pedidos de $0.01 a $50.00 MXN». No imprimir ni precargar secretos en mensajes, no añadir pruebas productivas automáticas. Estilos/roles de los avisos nativos de WooCommerce: verificar en instalación real.

**C15 · Media · Errores internos llegan tal cual al checkout · MEDIO.** `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:195`; `backend/store.py:63`, `:83`, `:95`, `:119`, `:123`, `:128`; `backend/router.py:387`. El comprador puede leer «firma inválida», nombres de campos (`totalCents`, `orderKey`), «máximo 3 cobros vivos» o «error al hablar con pey». Son recuperaciones del operador, no del cliente. Mapear errores estables a copy: capacidad/creación «Estamos preparando otros cobros. Espera unos segundos e intenta de nuevo»; servicio/configuración «No pudimos preparar el pago. Intenta de nuevo o contacta a la tienda»; límite «Este método admite pedidos de hasta $50.00 MXN. Elige otra forma de pago»; total pagado distinto «Este pedido requiere revisión de la tienda. Si ya pagaste, no vuelvas a pagar». Añadir códigos de error si hace falta, sin divulgar respuestas del proveedor. Notice de error con texto 16 px y acción del checkout existente; dimensiones/contraste efectivos NO VERIFICADOS con tema.

**C16 · Alta · Tienda afirma ausencia de pago para un pago tardío · MEDIO.** `backend/store.py:35`; `backend/core.py:324`; `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:223`. Una transacción tardía no válida para completar el pedido mantiene status pending y `expired=true`; `_out` devuelve expired y gracias afirma «venció sin pago» e invita a pagar otra vez. También un pago con importe incorrecto puede acabar aquí. Exponer la existencia de pagos que requieren revisión sin marcarlos pagados, y separar el vencido sin confirmación: «El QR venció. Si ya pagaste, no vuelvas a pagar; contacta a la tienda para revisar tu pago». Si el servidor conoce una excepción: «Recibimos un pago que necesita revisión. No vuelvas a pagar. Contacta a la tienda». Quitar la invitación indiscriminada a volver a pagar; ofrecer retorno al pedido solo cuando la revisión del servidor permita renovar. No conceder entrega ni aplicar el pago por el copy.

**C17 · Media · Conflicto de total no ofrece vía directa de ayuda · MEDIO.** `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:227`. La rama mismatch sí dice qué pasó y «no vuelvas a pagar», pero solo manda contactar y no entrega un enlace o referencia dentro del bloque. Mostrar «Pedido #[número] · Recibimos tu pago, pero cambió el total. No vuelvas a pagar» y botón «Contactar a la tienda» de 48 px hacia el canal de soporte configurado por ese comercio. Si no hay canal configurado, enlazar al detalle del pedido y explicar dónde pedir ayuda. No inventar teléfono, correo ni plazo de devolución; que el tema pueda tener contacto global queda NO VERIFICADO.

**C18 · Media · Pedido sin enlace guardado ofrece la raíz del backend como pago · MEDIO.** `wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php:236`. Si un pedido pendiente importado o incompleto carece de `_yacayo_pay_path`, se concatena cadena vacía y «Pagar con CoDi» abre `/`, la caja con acceso, no el QR. Validar la ruta almacenada antes de construir el enlace. Si falta: «No pudimos recuperar el enlace de este pedido. Reintenta la consulta o contacta a la tienda. Si ya pagaste, no vuelvas a pagar». Botón de consulta de 48 px, sin crear automáticamente otra orden. Nunca enviar al comprador al acceso de caja como recuperación.

**C19 · Media · 404 de navegación es una página vacía · MEDIO.** `backend/router.py:47`, `:82`, `:203`. GET público a `/coverage-not-found` devolvió 404 y **0 bytes**; `/pay/` o un token que no cumple patrón toman esa misma rama. No hay explicación, foco, título ni recuperación. Para navegación HTML pública emitir página es-MX, título «Enlace no disponible · Ya Cayó», h1 24 px, texto 16 px: «No encontramos esta página. Si ibas a pagar, pide al negocio que te comparta de nuevo el enlace. Si ya pagaste, no vuelvas a pagar». Botón «Volver» de 48 px con salida de historial cuando exista y alternativa explícita si no; no mandar por defecto al login de caja. Usar tinta `#1d1a2f`/blanco **16.92:1**, foco azul **5.99:1**. Mantener las respuestas de API como API; no envolver todos los 404 con HTML.

**C20 · Alta · Pagador no ve importe incorrecto ni segundo pago · MEDIO.** `backend/core.py:324`, `:380`; `backend/router.py:136`; `public/pay.html:102`. El servidor distingue invalid y duplicate, pero `_public` omite ambos. Con importe incorrecto queda «Esperando tu pago» e invitación a escanear otra vez; con segundo pago queda «Ya cayó tu pago», sin advertir el excedente. Añadir indicadores públicos mínimos derivados del servidor, sin transacciones ni datos bancarios: importe incorrecto «Recibimos un pago con un importe distinto. Pide al negocio que lo revise. No vuelvas a pagar»; duplicado «El negocio recibió más de un pago para este cobro. Pide que revisen el excedente». En invalid, ocultar la invitación a repetir mientras se revisa; en duplicate conservar la confirmación válida y sumar aviso. Texto 16 px, advertencia **5.29:1**, `role="status"`. No inferir devolución, monto recuperable ni entrega automática. Revisado por flujo de datos; sin pago real ni simulación de DB en esta pasada.

## Contrastes y criterios transversales

Cálculo propio sRGB/WCAG, `(Lclaro+.05)/(Loscuro+.05)`, redondeado. Texto normal AA ≥4.5:1; gráficos/foco/controles distinguibles ≥3:1. No atribuir a bordes decorativos requisitos de texto. Los controles inactivos no tienen mínimo WCAG de contraste; sí necesitan explicación y diferenciación. **44–48 px es el objetivo táctil solicitado**, no una afirmación de que todo control menor incumple WCAG 2.2 AA.

| Uso | Primer plano / fondo | Relación | Evaluación |
|---|---|---:|---|
| Titular/ayuda pagador | #5d5873 / #ffffff | 6.75:1 | AA; tamaño 13.6 px débil al sol, previa UX V08 |
| Texto secundario sobre página | #5d5873 / #e9e6f2 | 5.49:1 | AA |
| Espera pagador | #33308a / #e8e6fb | 8.88:1 | AA |
| Confirmado pagador | #0b7a52 / #e0f5ec | 4.70:1 | AA, margen reducido en exterior |
| Advertencia pagador | #8a5a00 / #fff1d0 | 5.29:1 | AA |
| Error pagador y maqueta | #a1262b / #fde8e8 | 6.33:1 | AA |
| Marca blanca en rosa | #ffffff / #d6246e | 4.84:1 | AA |
| Barra pagador sobre pista | #d6246e / #d3cde6 | 3.15:1 | Gráfico suficiente |
| Secundario maqueta | #5b6470 / #ffffff | 6.00:1 | AA |
| Espera maqueta | #164e8a / #e6f0fb | 7.32:1 | AA |
| Confirmado maqueta | #0b6b3a / #e4f5ea | 5.84:1 | AA |
| Advertencia maqueta | #8a5a00 / #fff3d6 | 5.37:1 | AA |
| Foco maqueta | #f5a623 / #ffffff | 2.03:1 | C10 |
| Borde input/secundario maqueta | #9aa3af / #ffffff | 2.55:1 | C10 |
| Borde tarjeta maqueta | #d9dde3 / #ffffff | 1.36:1 | Decorativo, no hallazgo |
| Foco propuesto/existente pagador | #0b5cd5 / #ffffff | 5.99:1 | ≥3:1 |

Caja y pagador ya comparten paleta, fuentes locales, estado textual, ticket y reducción de movimiento (`public/cashier.html:8`, `public/pay.html:7`, `:32`). La tienda delega apariencia al tema: no se puede afirmar consistencia de botones o contrastes sin render. La maqueta azul está identificada y no se sirve en AWS; no propongo rediseñarla. En copy, mantener «pago confirmado» para hechos del servidor, «registrado en caja» para registro manual y «pedido confirmado» para su aplicación en WooCommerce. No añadir logos o lenguaje de oficialidad ni usar CoDi/pey como marca propia.

## Verificación, fuentes y límites

- **Base:** HEAD `982fab348ed4632705b64e6597d9bd7e96993d78`. El hash recibido se preserva en la primera línea. `git hash-object intent.md` = **b63bd49a85ad23313d74e38f576725d1dd157106**, distinto de **49e037993828113e41fb0d78fb4c300b64f50e03**. No se recibió otro archivo de entrada al que atribuirlo; su correspondencia queda **NO VERIFICADA**. Modelo: GPT-6; variante y esfuerzo efectivos **NO VERIFICADOS** (no expuestos por la sesión). Esta escala UX no sustituye un dictamen P0/P1/P2 de PR.
- **Leídos antes del inventario:** `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md`, `intent.md`; referencia global de trabajo, incluidas «Revisión cruzada» y «Modelo y esfuerzo». Aplicados el servidor como autoridad (`docs/agentes.md:14`), simulación explícita (`:19`), marca (`:20`) y verificación declarada (`:30`). Leídos íntegros pagador, maqueta y plugin; router y apoyo `backend/store.py`, clasificación/vista de `backend/core.py`, `wordpress/README.md` y pruebas del plugin. Caja consultada solo para coherencia de estilos/copy; acceso de caja no pertenece a este alcance C.
- **Revisiones previas leídas al final:** después del inventario de código y las pruebas de DOM. Coincidencias conservadas en matriz: **UX V03/V08/V11/V12**, **visual V03/V06/V10**. No vuelvo a proponer su trabajo como hallazgo nuevo. C03/C04/C05 documentan aspectos adicionales y explican sus relaciones.
- **Navegador:** Chrome instalado, invocado headless con perfil temporal, viewport solicitado 390×844 y captura a scratch; abortó con **134**, sin imagen. No hay capturas. **NO VERIFICADO:** render a 390 px, desbordes, 200% zoom, dimensiones táctiles finales, posición de ayudas, scroll, teclado virtual, foco visual real, VoiceOver/TalkBack, sonido, contraste físico y lectura/escaneo al sol. jsdom no puede medirlos. Las medidas CSS son declaradas o propuestas, no dimensiones de captura.
- **DOM con jsdom:** ejecutados script real de `pay.html` y `mockup.html` en scratch, con `fetch` y relojes de intervalo controlados. Pagador: pending, paid, delivered, expired, counter, late, QR ausente, vencimiento local, 404/401/429/500/502, fallo inicial, fallo después de pending/expired/late/paid, recuperación y petición que nunca resuelve. Maqueta: las siete opciones, recibo, entrega disabled, QR atenuado y selección de tabs. No se usó un servidor para inventar pagos; son respuestas ficticias locales. La imagen inválida usada para construir DOM no prueba decodificación: ausencia de manejo `onerror` comprobada por código. JSON ilegible, 403 y fallo de decodificación de imagen se revisaron por código, sin reproducirlos en un navegador.
- **Producción, solo GET sin sesión:** [inicio](https://pey.drkingsia.com/) 200; [enlace sintético inexistente](https://pey.drkingsia.com/pay/coverage-invalid) 200 para el shell; [consulta de ese token](https://pey.drkingsia.com/api/payment/coverage-invalid) 404 JSON; [ruta desconocida](https://pey.drkingsia.com/coverage-not-found) 404 sin content-type y cuerpo 0 bytes. Tras descomprimir gzip, el HTML público del pagador fue idéntico byte por byte a `public/pay.html`. No se probaron tokens reales ni titular configurado; ninguna sesión, pago, credencial o despliegue. La herramienta web no pudo abrir estas URLs; los resultados anteriores proceden de curl local, no de render web.
- **WooCommerce:** inspección PHP/contratos y README, sin WordPress/MySQL/tema ni checkout ejecutados; estados de gracias razonados por ramas. **NO VERIFICADO:** plantillas nativas de gracias/correo, encabezado general «pedido recibido» del tema, indicador de envío durante 25 s, enlaces de contacto globales, recuperación con cuenta invitada, refresh con lector real y cron horario. No hay correos propios del plugin; `payment_complete()` puede activar los de WooCommerce. No certificar contenido ni entrega de esos correos.
- No hubo cambios de código ni ejecución de `node --test && sh scripts/py-test.sh`; no se certifican pagos, idempotencia ni producción con esta revisión UX. Solo se escribe este informe en el repo; dependencias y experimentos en `/private/tmp/payer-coverage`. La matriz contiene **172 ítems**, todos con veredicto; sus OK se limitan a las evidencias descritas.

Atender primero **C02, C04, C16 y C20** por invitaciones a repetir pagos y excepciones ocultas; después **C01/C03/C06/C19** por recuperación. Los cambios de maqueta quedan detrás de pagador y tienda. Integrar las coincidencias previas sin contarlas dos veces y validar en un móvil a 390 px antes de dar por resueltos tamaños y navegación.
