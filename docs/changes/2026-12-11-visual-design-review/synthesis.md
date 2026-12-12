# Síntesis · Revisión del diseño visual (11-dic-2026)

Fuentes: 8 informes de Codex en esta carpeta (V01–V12 UX, V01–V10 visual, A01–A25 acceso, B01–B24 caja, C01–C20 pagador/tienda, R01–R05 capturas, G01–G06 Cognito) y 27 capturas a 390 px. Los IDs se repiten entre informes; aquí se citan con su prefijo de origen (UX, VIS, A, B, C, R, G) y los duplicados se fusionan.
Tamaños: **RÁPIDO** ≤ 2 h · **MEDIO** ≤ 1 día · **GRANDE** no cabe antes del **15-dic 23:59**. Son tamaños sueltos; la suma no cabe entera.

## Diagnóstico
La identidad (rosa/tinta, ticket, sello) y los contrastes de texto **están bien**; no se recomienda cambiar marca, fuentes ni paleta. Los problemas no son de estilo sino de **certeza operativa**:
1. **Cuál cobro es cuál** y si ya se pagó (varias ventas, ruido, otra pestaña abierta).
2. **Qué se cobra de verdad** (prueba $0.01 frente a total de lista) y qué pasó tras una acción (sin señal de actividad ni de resultado).
3. **Estados malos que parecen buenos**: consulta colgada, error de servicio dicho como «sin conexión», excepciones tapadas por «Pagado», QR roto sin salida.
4. **Pagador remoto con textos de mostrador** y sin forma de pagar con un solo celular.
5. **Acceso (Cognito)**: salto de dominio, de tono («usted») y de identidad, sin garantía de controles táctiles de 44 px.

Lo que las capturas mostraron con render real: el QR roto de la caja (en el entorno simulado; B24/VIS V07), $100.00 destacado frente a $0.01 de prueba (UX V04), confirmación invisible tras pagar (UX V01), y R01–R05 (composición). 15/16 son el mismo estado (pagado): **falta capturar el pagador pendiente con QR válido**.

## A. Lo que recomiendo hacer antes del 15-dic (por hitos, ordenado)

### Hito 1 · CSS y microcopy, un PR (≈ 1 día en total, sin lógica de pago)
| ID | Qué | Tam. |
|---|---|---|
| UX V03 + C05 (parte copy) | Pagador: «Escanea desde otro celular; si solo tienes este, pide otra forma de pago». Quitar «muestra en caja» cuando el origen es la tienda solo si el servidor lo informa; si no, copy neutro. | R |
| UX V08 / VIS V04-V05 | Texto operativo a 16 px; CTA `#a8174f` (7.24:1); total 40–48 px; miles `$1,250.00` | R |
| R01, R03, R04, R02 | Botones de acceso con 12 px de separación; restas 48×48 con filas separadas; Hablar secundario cuando Cobrar está disponible; precio siempre en la misma posición | R |
| VIS V06 | Copy de excepciones («No pudimos confirmar… no entregues hasta ver la confirmación»; vencido/tardío/duplicado) | R |
| VIS V02 | Estado confirmado grande (24 px, sello 40 px, borde 6 px) | R |
| A18 | Foco blanco en la cabecera oscura (2.82:1 → 16.92:1) | R |
| B13, B14, B15, B18, B21, B23 | Títulos y vacíos del reporte («Cobros CoDi recientes»), aviso de dictado sin «se guardan al cerrar», Agregar vacío responde, `:active` sin transform con movimiento reducido | R |
| R05, C08, VIS V08 | Ocultar «¿Aún no tienes CoDi?» tras pagar/enlace inválido; enlace externo avisa «abre otra pestaña»; panel de cambios con jerarquía | R |
| A19 | Títulos por pestaña, `theme-color` también en el pagador (favicon propio requiere estático nuevo) | R |

### Hito 2 · Certeza en la caja (cambio mediano: toca el flujo de cobro; ≈ 1.5 días)
Prioridad dentro del hito:
1. **UX V04 + R04**: en prueba, CTA «Probar QR · $0.01»; $0.01 como importe principal, total de lista como «ilustrativo».
2. **UX V01 + VIS V02**: bandeja de pago confirmado visible en cualquier pestaña («#42 · 2 cafés · $50.00 · Ver cobro»), alimentada solo por el servidor.
3. **UX V02 / VIS V01 / B12 / A22**: tarjetas de «En espera» con identidad (folio, concepto, vence en) y mensajes ligados al cobro, no heredados.
4. **B24 / VIS V07 / C04**: QR sin imagen o no decodificable → aviso y «Volver a cargar el mismo cobro»; nunca «pide un cobro nuevo» (hay un cobro vivo por orden).
5. **B01**: congelar la edición de la venta mientras se crea el cobro.
6. **B07**: «Pagado» no debe tapar duplicado/tardío/importe incorrecto que sí llegaron.
7. **UX V06 / B09 / B10 / B06 / A14**: guardar productos con venta abierta (avisar antes del botón), no perder la edición durante el PUT, éxito visible fuera del panel oculto.

### Hito 3 · Pagador y estados degradados (≈ 1 día)
- **A09 / C01 / C02 / C03 / C06**: plazo de cliente en las consultas con liberación en `finally`, «Está tardando…», reloj en cero oculta el QR (el servidor sigue decidiendo), 429/5xx distintos de «sin conexión», siempre «Si ya pagaste, no vuelvas a pagar».
- **A10 / A11 / B05 / B11**: «Revisando pago…» / «Registrando en caja…», botones bloqueados durante la operación, resultado dicho.
- **C20 / C16**: exponer en el contrato público que hay un pago por revisar (importe distinto, duplicado, tardío) sin marcarlo pagado. **Toca backend → decidir con Diego**; si no cabe, al menos que la tienda no diga «venció sin pago» (C16, Alta).

### Hito 4 · Acceso (infra; requiere `cdk diff` + `cdk deploy` con aprobación)
- **G03** (secundario en tinta), **G04** (favicon), **G06** (correo con «vuelve a la pantalla de acceso»): RÁPIDOS, solo CDK.
- **G02 + A25**: wordmark «Ya Cayó» en el logo de Cognito (MEDIO) + frase previa en la pantalla de la caja («Te llevaremos al inicio de sesión de Ya Cayó y volverás aquí»). El «usted» de Cognito **no se puede reescribir**; se mitiga, no se elimina.
- **A01, A02, A03, A06, A20**: acceso propio con estado «Abriendo/Terminando de entrar…», errores mapeados, salida clara. MEDIO; mejor junto al Hito 2.
- No se escribe ninguna credencial en Cognito en ningún caso.

## B. Después de la entrega o solo si sobra tiempo
- **MEDIO**: A05 (aviso de sesión vencida que descarta la cuenta), A07 (negocio visible tras entrar), A08/B22 (estados de carga), A12/B04 (reporte con hora de actualización), A15, A16, A17 (foco), A21, A23, A24, B02, B03, B08, B16–B20, UX V05 (preguntas de voz escritas), UX V07/B17 (foco y nombre accesible), UX V09/VIS V09 (catálogo vacío, quitar con deshacer), UX V10 (compartir falla en silencio), A04, C07, C14, C15, C17–C19 (tienda y 404 con página).
- **WooCommerce** (UX V11, VIS V10, C14–C18): solo si se muestra esa vía en el video; sin capturas de tienda ni tema, **no verificado**.
- **Maqueta** (C09–C13): no se sirve en producción; solo C12/C13 (rótulos) si se enseña.

## C. GRANDE: declarar el límite, no prometer
- **UX V12**: pagar con un solo celular (requiere API/consentimiento del banco). Antes de la entrega solo se aplica el copy de UX V03 y se declara el límite en `instrucciones.md`.
- **G01**: controles de Cognito a 32 px (sin ajuste soportado de 44 px; la alternativa es un login propio completo). **G05**: dominio propio `auth.drkingsia.com` (certificado us-east-1, DNS, ciclo de login). Ambos quedan como límites conocidos.

## D. Qué no tocar (coincidencia de los informes)
Rosa/tinta, ticket dentado y sello; fuente del sistema; pestañas y venta separada del cobro; «Por reglas, sin IA»; rótulos de lo simulado; confirmación solo del servidor; un cobro vivo por orden; sin sellos de oficialidad de pey/Banxico; sin ondas/confeti inventados; no adoptar paleta ni reglas de marca de otro negocio (del bot «kings ia» solo se tomaron principios: una acción dominante, estado como bloque con palabra, nunca decir «no se cobró» ante una consulta fallida, números grandes y agrupados). La respuesta del bot vive fuera del repo.

## E. Qué falta verificar (no está capturado ni probado)
Pagador pendiente con QR válido; excepciones en caja y pagador; cobro lento/creación fallida; voz en cada fase; catálogo vacío/conflicto; reportes vacío/error; varias ventas del mismo importe; WooCommerce con su tema; Cognito autenticado, correo recibido y foco de errores. Se pueden capturar con el servidor local y datos ficticios (sin tocar producción).

## F. Decisiones que necesito de Diego
1. ¿Apruebas los hitos 1–4 en ese orden (un PR por hito; el 2 como cambio mediano)? ¿O recortamos a 1 y 2 y dejamos infra/Cognito para después del corte?
2. C20/C16 (contrato público de excepciones): ¿se toca backend antes de la entrega?
3. ¿Capturo antes los estados faltantes (≈ 1 h) o aplicamos primero el Hito 1?
4. `capturas/` (≈ 3 MB): ¿se sube al repo público (datos ficticios, ya rotulados) o queda local?

## G. Segunda ronda de evidencia (capturas 21–44; `review-captures2-codex.md`, S01–S04)
Codex vio 30 capturas nuevas: confirma que **no hay refutaciones**, y que la evidencia sube la prioridad de certeza compartida caja/pagador. Cambios al plan de la sección A:
1. **Nuevo hito 1 de certeza** (antes del CSS): C20 + B07 + C02/C04 + S02 (importe distinto en el pagador sigue en «Esperando» con QR; el duplicado queda oculto bajo «Pagado»; reloj en 00:00 con QR visible; QR ausente invita a otro cobro). El CSS pasa a hito 2.
2. **S01 (Alta, medio):** el error de creación (`error al hablar con pey`, texto interno) cae detrás de la barra fija; reservar una región de estado dentro de la barra y mapear el mensaje.
3. **S02 (Alta, medio):** la bandeja de UX V01 debe incluir también incidencias (monto no coincide, tardío, duplicado) con folio.
4. **S03 (rápido):** pagador vencido conserva «Vas a pagar» y la tarjeta de activación de CoDi. **S04 (medio):** el reporte lista excepciones sin «Ver cobro #N».
5. **Baja:** VIS V02 (sello grande; ya domina; primero mostrar el duplicado). **Se matiza UX V03:** el texto «otro celular» ya existe; falta anticiparlo y corregir el paso 3 de la ayuda. **Sube:** UX V09 si se muestra un comercio sin catálogo (41 confirma la instrucción imposible).
6. **C16 (tienda)** sigue alto pero no está verificado con captura propia.
Límites de la evidencia: QR de relleno no escaneable; estados 28–31 y 40–41 con respuesta alterada en el cliente; 25=25b y 31=32; no existe captura de consulta colgada ni de acceso propio. Falta capturar (lista en el informe, §5): secuencias limpias de fallo de creación, tres cobros con evento de pago en vivo, cruces paid+invalid/late, WooCommerce, voz.
