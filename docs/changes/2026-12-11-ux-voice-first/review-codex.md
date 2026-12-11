# Auditoría UX/UI móvil y voz · Ya Cayó

**Diagnóstico:** la marca tiene personalidad; la interacción todavía se siente como un formulario apilado. La caja presenta demasiadas tareas a la vez y obliga a seguir el ritmo del sistema al hablar. La mejora decisiva sería organizarla alrededor de cuatro momentos: **armar cuenta → confirmar → mostrar QR → Ya cayó**.

Auditoría por lectura de código, razonando sobre 390 px. Sin red ni cambios en archivos. Leí `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md`, `docs/arranque.md`, `docs/contexto.md` y las secciones indicadas del flujo global. Inspeccioné los tres archivos solicitados y ejecuté comprobaciones puras del parser en memoria.

**NO VERIFICADO:** render real, altura de ~1500 px, comportamiento de teclados, permisos, reconocimiento con ruido, latencias, lectores de pantalla y zoom en dispositivo. Las prioridades siguientes son de producto, no severidades de un PR.

## 1. Diagnóstico: por qué se siente plano

### U01 · Dos ventas compiten por la misma pantalla

**Evidencia:** `public/cashier.html:104`, `:127`, `:209`, `:298`, `:416`. El detalle seleccionado y «Nueva venta» pueden estar visibles simultáneamente. «Nueva venta» solo desplaza y enfoca el campo; no retira el detalle.

**Efecto:** después de cobrar, el ticket anterior sigue dominando la pantalla. El cajero debe distinguir entre el monto anterior y la cuenta que está armando. La longitud también viene de acumular estados, no solo de los espacios.

**Propuesta:** mostrar una superficie principal por momento. Durante preparación, cuenta y productos; durante espera, monto y QR. Al iniciar otra venta, plegar el cobro anterior en una franja recuperable, conservando su seguimiento y sus avisos. Cambiar la vista nunca debe cancelar ni recrear un cobro.

**Prioridad:** alta.

### U02 · El total menos destacado es el que se necesita decidir

**Evidencia:** `public/cashier.html:51`, `:80`, `:490`. El cobro seleccionado y Reportes usan montos de `2.3rem`; el total de la cuenta en preparación es un `div` en negritas de tamaño normal.

**Efecto:** agregar productos tiene poco resultado visual. Se busca el total justo antes de cobrar, cuando debería poder comprobarse de reojo.

**Propuesta:** total de preparación de `44px`, siempre próximo a la acción principal; lista compacta de cantidades encima. Si hay modo de prueba, importe real junto al total: «Cuenta $75 · se cobrará $0.01 de prueba».

**Prioridad:** alta.

### U03 · Demasiados elementos tienen el mismo volumen visual

**Evidencia:** `public/cashier.html:14`, `:40`, `:44`, `:64`, `:129`, `:140`. Tarjetas blancas, bordes redondeados, recuadro rosa discontinuo y varios botones similares; tanto hablar como cobrar usan el mismo tratamiento principal.

**Efecto:** la pantalla ofrece una sucesión de cajas, sin una acción dominante por estado. «Agregar», catálogo, voz y cobro parecen pasos equivalentes.

**Propuesta:** una sola acción rosa dominante: **Hablar** al preparar; **Cobrar $75 con CoDi** al revisar. Productos como controles neutros; texto como alternativa discreta. Reservar el borde dentado al ticket y eliminar el borde discontinuo del asistente.

**Prioridad:** media.

### U04 · La explicación técnica ocupa el lugar de la orientación

**Evidencia:** `public/cashier.html:130`, `:132`, `:134`, `:146`, `:159`, `:168`, `:263`.

**Efecto:** reglas, IA, proveedores, advertencias y excepciones aparecen junto a la tarea frecuente. La primera impresión se parece a una herramienta que hay que estudiar.

**Propuesta:** encabezado operativo: «Di qué vas a cobrar» y ejemplo «Dos cafés y un pan». Mantener visible un rótulo breve de reglas/IA y el modo de prueba; reunir el detalle de procesamiento en una ayuda accesible antes de activar voz. En espera: «Esperando confirmación del banco» y debajo «Entrega cuando aquí diga “Ya cayó”».

**Prioridad:** media.

**Ya está bien:** rosa reconocible, ticket dentado y sello aportan identidad sin necesitar fotografías ni una ilustración protagonista (`cashier.html:7`, `:27`, `:29`).

## 2. Flujo de cobro: pasos y toques

Supuesto: sesión iniciada, catálogo cargado, cuenta vacía, **dos cafés y un pan**, sin errores. No incluyo los toques dentro de la app bancaria.

| Vía | Secuencia actual | Interacción del cajero |
|---|---|---|
| Botones | Café → Café → Pan → Cobrar con CoDi → mostrar QR → esperar pago | **4 toques**, más desplazamiento si hace falta |
| Voz | Hablar → oír pregunta → dictar pedido → oír total/pregunta → decir CoDi → oír petición de confirmación → decir confirmo → mostrar QR | **1 toque + 3 intervenciones habladas** |
| Voz diciendo «es todo» | Igual, pero «es todo» provoca otra pregunta sobre método | **1 toque + 4 intervenciones habladas** |
| Siguiente venta por botones | Nueva venta → repetir selección y cobro | **5 toques** para el mismo pedido |
| Siguiente venta por voz | Nueva venta → Hablar → conversación | **2 toques + 3 intervenciones habladas** |

Evidencia: `public/cashier.html:363`, `:416`, `:466`, `:699`, `:720`, `:732`, `:742`, `:744`.

El permiso inicial del micrófono puede agregar interacción: **NO VERIFICADO**. El pagador escanea, autoriza en su banco y el servidor confirma; eso no se elimina con diseño.

La caja consulta cada **2 s** y el pagador cada **4 s** (`cashier.html:774`; `pay.html:122`). Son intervalos programados, **no latencias medidas**.

### U05 · Crear el cobro tiene poca retroalimentación de progreso

**Evidencia:** `public/cashier.html:349`, `:351`, `:355`, `:356`. Se deshabilitan acciones, se crea y se consulta antes de desplazar al QR; no cambia el texto a un estado de creación.

**Efecto:** ante una respuesta lenta, el cajero puede dudar si el toque funcionó.

**Propuesta:** «Creando cobro…» en la acción y luego «Actualizando estado…» si corresponde. Conservar el identificador de intento existente en reintentos; ante respuesta incierta, «Estamos recuperando el cobro» sin ofrecer crear otro automáticamente.

**Prioridad:** alta.

## 3. Voz primero

### U06 · La conversación tiene esperas obligatorias entre turnos

**Evidencia:** `public/cashier.html:669`, `:676`, `:686`, `:699`, `:720`, `:742`. Primero termina la síntesis; después se crea otro reconocimiento. El camino mínimo reproduce tres mensajes antes de generar el QR.

**Efecto:** hablar pronto puede significar hablar cuando el sistema todavía no escucha. El cajero aprende a esperar a la máquina.

**Propuesta:** primer toque abre escucha inmediatamente con señal visual; pregunta hablada solo si hay silencio. Para una frase completa, leer una sola recapitulación: «Dos cafés y un pan. Son 75 pesos, con CoDi. Di confirmo». Mantener separados síntesis y escucha para evitar que la app se reconozca a sí misma; mostrar claramente la transición. La mejora inmediata viene de **reducir turnos**, no de prometer reconocimiento continuo.

**Prioridad:** alta.

### U07 · Se rechazan frases naturales y se pierden partes en otro turno

**Evidencia:** `public/voice.js:49`, `:58`, `:63`, `:69`; `public/cashier.html:723`.

Comprobaciones directas:

- «dos cafés y en CoDi», en `next` → `mixed`.
- La misma frase en `order` → texto completo enviado a interpretar; su resultado posterior es **NO VERIFICADO**.
- «CoDi y un pan», en `method` → acepta CoDi y omite el pan.
- «quita un café y en CoDi», en `next` → texto completo; no separa el método.

**Efecto:** una misma forma de hablar funciona distinto según el turno. El caso del pan puede dejar una cuenta incompleta sin avisar de esa omisión.

**Propuesta:** interpretar pedido, correcciones y método en una propuesta conjunta, conservando todos los fragmentos. Si queda texto sin resolver, pedir aclaración. Aplicar cambios, leer el nuevo total y exigir «confirmo» después. El servidor sigue validando productos, precios y cobro.

**Prioridad:** alta; toca lógica de la cuenta.

### U08 · Durante la escucha no se ve qué está entendiendo

**Evidencia:** `public/cashier.html:676`, `:677`, `:679`, `:704`. `interimResults = false`; se muestra «Escuchando» y el texto llega al campo después del resultado final.

**Efecto:** con ruido, no se distingue entre micrófono activo, reconocimiento útil o una frase equivocada.

**Propuesta:** transcripción provisional grande, marcada «Estoy oyendo…». Solo el resultado final puede proponer cambios. Debajo: total estable y último cambio aceptado. No anunciar cada palabra provisional al lector de pantalla.

**Prioridad:** alta.

### U09 · Un fallo termina demasiado pronto en «usa los botones»

**Evidencia:** `public/cashier.html:677`, `:701`, `:706`, `:708`, `:746`. Los errores de reconocimiento se ignoran; varios fallos terminan el flujo. Una confirmación no aceptada cancela el intento de cobro.

**Efecto:** silencio, permiso denegado y frase dudosa reciben recuperación poco específica. Puede parecer que se perdió toda la cuenta, aunque siga armada.

**Propuesta:** distinguir «No oí nada», «No tengo permiso» y «Oí “…”». Conservar la cuenta; ofrecer repetir el último turno. Si falla «confirmo», volver a leer total y método antes de abrir una nueva ventana de confirmación. Nunca cobrar por un «sí» aislado.

**Prioridad:** alta.

### U10 · El pago no enlaza con la siguiente venta por voz

**Evidencia:** `public/cashier.html:323`, `:416`, `:749`, `:758`. El flujo acaba al crear el QR. El aviso de pago es independiente y «Nueva venta» enfoca texto.

**Efecto:** la promesa de manos libres dura una venta. Además, iniciar otra puede abrir el teclado sin necesitarlo.

**Propuesta:** modo opcional «Atender por voz», activado explícitamente. Tras pago confirmado: «Ya cayó. ¿Otra cuenta?», con escucha breve y visible; fuera de ella, micrófono apagado. Pausar al ocultar la página. Mostrar alternativa táctil permanente. Viabilidad y permisos entre turnos: **NO VERIFICADO en dispositivo**.

**Prioridad:** media, después de estabilizar U06–U09.

### U11 · Los avisos de pago pueden competir con la conversación

**Evidencia:** `public/cashier.html:273`, `:323`, `:670`. Los avisos se encolan mediante síntesis; el flujo de voz usa `speechSynthesis.cancel()`.

**Efecto:** existe posibilidad de interrupción o cancelación entre un aviso y una lectura operativa; la ocurrencia real es **NO VERIFICADO**.

**Propuesta:** un coordinador de audio. Nunca superponer reconocimiento con avisos. Si un aviso interrumpe una recapitulación de cobro, invalidar esa confirmación y volver a leerla. Aviso corto de pago, con importe para distinguir ventas.

**Prioridad:** alta para una experiencia de voz continua.

### Guion propuesto

Ejemplo ilustrativo, sin cambiar precios reales:

> **Cajero, tras activar escucha:** «Cóbrale dos cafés y un pan con CoDi».  
> **Caja, después de resolver la cuenta:** «Dos cafés y un pan. Son 75 pesos, con CoDi. Di confirmo».  
> **Cajero:** «Confirmo».  
> **Caja:** «QR listo».  
> **Después de confirmación del servidor:** «Ya cayó: 75 pesos».

Corrección:

> «Quita el pan».  
> «Dos cafés. Son 50 pesos, con CoDi. Di confirmo».

Requiere interpretación conjunta, estados explícitos de conversación y confirmación ligada a la versión vigente de cuenta/método. **No propongo relajar la confirmación hablada.** En ruido de mostrador conviene reducir palabras de la caja, mantener escucha acotada y ofrecer botones grandes, sin activación permanente por palabra clave para esta entrega.

## 4. Productos por voz

### U12 · Ya guarda conversando, pero exige descubrir otra herramienta

**Evidencia:** `public/cashier.html:213`, `:515`, `:560`, `:765`; `public/voice.js:126`.

**Efecto:** cambiar de pestaña detiene la voz. La persona debe saber que productos y venta tienen conversaciones distintas.

**Propuesta:** micrófono accesible desde cualquier sección, con órdenes explícitas:

- «En productos, agrega té a veinte pesos».
- «En productos, cambia el café a veintiocho».
- «En productos, elimina el jugo».

«Quita un café» sigue siendo una corrección de venta; si falta contexto, preguntar «¿De esta cuenta o del catálogo?».

**Prioridad:** media.

**Corrección a la premisa:** hoy no exige necesariamente tocar Guardar aparte. `confirmSave()` lee los cambios y acepta «guarda los cambios» en la misma conversación (`cashier.html:569`, `:574`).

### U13 · Guardar productos puede borrar trabajo de venta

**Evidencia:** `public/cashier.html:168`, `:568`, `:627`. Existe advertencia y guardar llama a `clearTicket()`.

**Efecto:** cambiar un precio en medio de una venta obliga a reconstruir la cuenta. Llevar la edición a cualquier pantalla amplificaría este problema.

**Propuesta para pocos días:** permitir preparar cambios desde cualquier pantalla, pero posponer su guardado hasta cerrar o vaciar la cuenta. Explicación: «Preparé el cambio. Guárdalo al terminar esta venta». No recalcular silenciosamente una cuenta ya revisada.

**Prioridad:** alta antes de globalizar el micrófono.

### U14 · Las reglas del catálogo no siempre coinciden con una conversación natural

**Evidencia:** `public/voice.js:145`, `:147`, `:155`. Las coincidencias son estrictas; no permite modificar en la misma frase un producto recién agregado. Comprobado: «agrega té a 20 y cambia té a 25» falla completo.

**Efecto:** reformular o corregirse dentro de una frase obliga a empezar de nuevo; la experiencia cambia si hay respaldo de IA.

**Propuesta:** mostrar qué no se entendió y conservar intacto el borrador. En confirmación, leer **todo el cambio pendiente**, incluyendo eliminación y precio anterior/nuevo; aceptar exclusivamente «guarda los cambios». No usar tolerancia de nombres para eliminar sin aclarar ambigüedades.

**Prioridad:** media.

## 5. Móvil y accesibilidad

### U15 · La navegación está al pulgar; la tarea principal depende del scroll

**Evidencia:** `public/cashier.html:75`, `:87`, `:131`, `:140`, `:466`, `:487`.

**Efecto:** las pestañas están siempre disponibles, pero hablar, revisar total y cobrar se separan conforme crece la cuenta. Cada toque reconstruye el menú completo.

**Propuesta:** barra inferior contextual, encima de las pestañas, con total y una acción de al menos `56px`. Conservar el foco del producto al actualizar cantidades. Hacer controles de cantidad de `48×48px`; el mínimo general actual de altura no garantiza ese ancho.

**Prioridad:** alta.

### U16 · Teclado, orientación y zoom necesitan una disposición flexible

**Evidencia:** `public/cashier.html:5`, `:71`, `:75`, `:416`; `public/pay.html:5`. El editor fija columnas de `6.5rem` y `44px`; no hay gestión del viewport visual. Caja contempla safe area inferior, sin `viewport-fit=cover`.

**Efecto:** el teclado puede competir con navegación y acciones; con ampliación, el nombre del producto pierde espacio frente a columnas fijas. Oclusión o desbordamiento reales: **NO VERIFICADO**.

**Propuesta:** «Nueva venta» sin foco automático en texto; foco solo al elegir escribir. Editor en dos filas bajo `360px`; navegación con altura adaptable. Si se usa pantalla extendida, añadir `viewport-fit=cover` y proteger también laterales en horizontal. No bloquear orientación ni zoom. Comprobar 200 % y 400 % antes de entregar.

**Prioridad:** alta.

### U17 · Hay buena base accesible, pero las actualizaciones pueden desorientar

**Evidencia:** `public/cashier.html:138`, `:214`, `:356`, `:465`, `:467`, `:490`, `:499`.

**Efecto:** reconstruir controles puede perder foco; un `aria-live` que contiene lista y botones puede anunciar demasiado. Desplazar al QR no comunica por sí solo un cambio de contexto al lector. Los campos de productos repiten etiquetas sin identificar la fila.

**Propuesta:** conservar nodos y foco; región de anuncios separada: «Agregué un café. Total 50 pesos». Al mostrar QR, enfocar su encabezado con `tabindex="-1"`. Etiquetas «Precio de Café», «Eliminar Café» y rótulos visibles en el editor.

**Prioridad:** alta.

**Contraste comprobado por cálculo:** blanco sobre rosa `#d6246e` ≈ **4.84:1**; texto secundario `#5d5873` sobre blanco ≈ **6.75:1**. No hay evidencia para afirmar que toda la paleta falla. Interacción con lector y contraste de todos los estados: **NO VERIFICADO**.

### U18 · Falta distinguir instalación, conexión y confirmación

**Evidencia:** `public/cashier.html:96`, `:326`, `:449`, `:418`; `public/pay.html:103`. En los HTML inspeccionados no aparecen manifest, `theme-color` ni registro de service worker; tampoco vibración.

**Efecto:** se pierde oportunidad de una experiencia más integrada al teléfono. Sin conexión se necesita saber qué acciones siguen siendo útiles y cuál fue la última consulta.

**Propuesta:** mostrar «Sin conexión · última consulta hace…»; permitir preparar cuenta, mantener bloqueado el cobro. Si vuelve la conexión, consultar antes de habilitar. Añadir `theme-color`; instalación solo si se completa manifest e iconos. No cachear estados de pago como confirmaciones actuales. Vibración opcional y breve únicamente tras confirmación del servidor; sonido sin depender de vibración.

**Prioridad:** conexión alta; instalación baja. Existencia de PWA fuera de estos archivos: **NO VERIFICADO**.

**Ya está bien:** botones con altura mínima de 44 px, foco visible, zoom permitido, avisos dinámicos, reducción de movimiento y wake lock con fallo tolerado (`cashier.html:5`, `:14`, `:17`, `:32`, `:418`).

## 6. Pagador y primera vez de un jurado

### U19 · El enlace explica el pago, pero deja un callejón en el mismo celular

**Evidencia:** `public/pay.html:55`, `:57`, `:62`.

**Efecto:** entiende monto, titular y QR; si abrió el enlace en su propio teléfono, la instrucción le exige otro dispositivo. No encuentra una acción resolutiva.

**Propuesta:** ayuda visible «¿Estás pagando desde este celular?» → «Pide que te muestren el QR en caja». En caja, priorizar «Mostrar QR» para venta presencial y dejar compartir como alternativa. No prometer abrir el banco, importar el QR ni pagar con tarjeta sin soporte comprobado.

**Prioridad:** alta.

### U20 · La confianza empieza con una advertencia, y el titular queda pequeño

**Evidencia:** `public/pay.html:40`, `:52`, `:57`, `:79`, `:80`, `:107`.

**Efecto:** lo primero es «Esperando tu pago» y una advertencia sobre capturas; el nombre de quien cobra queda en texto secundario. Si falta imagen, aparece el contenido crudo del QR, poco útil para una persona.

**Propuesta:** orden inicial: **titular → monto → concepto → QR → vencimiento → estado**. Mantener la advertencia como apoyo. Si falta imagen: «No pudimos mostrar el QR. Pide ayuda en caja», con reintento; datos técnicos dentro de un desplegable. Tras pagar: «Pago confirmado. Caja también recibirá el aviso», evitando que mostrar la pantalla parezca una prueba suficiente.

**Prioridad:** alta.

### U21 · Reportes mezcla venta registrada y dinero confirmado en el titular

**Evidencia:** `public/cashier.html:387`, `:391`, `:215`, `:407`. «Total de hoy» suma métodos verificados y no verificados; el reporte se consulta al entrar o actualizar.

**Efecto:** una mirada rápida puede interpretar ese total como ingreso confirmado. Además, un reporte abierto puede quedarse atrás mientras otros estados se actualizan.

**Propuesta:** encabezar «Ventas registradas»; debajo, dos cifras explícitas: «CoDi confirmado» y «Otros medios · sin verificar». Mostrar hora de actualización; actualizar al volver a primer plano si Reportes está abierto.

**Prioridad:** media.

**Primera impresión prevista, NO VERIFICADA con personas:** el pagador probablemente entiende antes el producto que el cajero. La entrada de caja solo ofrece acceso (`cashier.html:97`); añadir una frase: «Di la cuenta, muestra el QR y recibe la confirmación». Conservar los rótulos de reglas/IA y prueba; nunca presentar el total ilustrativo como dinero cobrado.

## 7. Dirección visual concreta

**Dirección: una caja rápida con personalidad de ticket.** Conservar rosa, sello «YA CAYÓ» y borde dentado. Quitar competencia visual alrededor. Sin fotografías decorativas: consumirían espacio sin ayudar a cobrar.

Propuesta de variables nuevas, con nombres técnicos en inglés:

```css
:root {
  --ink: #211b2b;
  --muted: #625a69;
  --canvas: #f5f1f4;
  --surface: #ffffff;
  --line: #e4dbe2;

  --brand: #d6246e;
  --brand-pressed: #a8174f;
  --brand-soft: #fff0f6;

  --success: #0b7a52;
  --success-soft: #e0f5ec;
  --warning: #8a5a00;
  --warning-soft: #fff1d0;
  --danger: #a1262b;
  --focus: #0b5cd5;

  --font-body: system-ui, -apple-system, sans-serif;
  --font-display: ui-rounded, system-ui, sans-serif;

  --radius-control: 12px;
  --radius-panel: 20px;
  --tap-size: 48px;
  --action-height: 56px;
  --page-gap: 16px;

  --motion-press: 80ms;
  --motion-state: 180ms;
  --motion-stamp: 320ms;
}
```

Aplicación ligada a U01–U04 y U15:

| Elemento | Valor / comportamiento |
|---|---|
| Texto operativo | `16px/1.45`; ayuda `14px/1.4` |
| Encabezado de tarea | `24px/1.15`, peso `800` |
| Total | `2.75rem/1.05`, peso `800`, `font-variant-numeric: tabular-nums` |
| Márgenes | 16 px laterales; grupos separados 24 px; filas 8 px |
| Botón de voz | 56 px mínimo; icono SVG de 24 px y texto «Hablar» |
| Productos | Fondo blanco, borde suave, cantidad visible; precio secundario |
| QR | Blanco limpio, sin borde discontinuo; ancho máximo 280 px, adaptable |
| Ticket | Borde dentado actual; sombra `0 8px 24px #211b2b0a` |
| Escuchando | Indicador estático y texto; sin onda ficticia de volumen |
| Cambios de estado | Opacidad/desplazamiento de 4 px en 180 ms |
| Pago confirmado | Sello una vez, 320 ms; no repetir al consultar |
| Movimiento reducido | Sin animación ni desplazamiento |

Aumentar el QR no debe reducir ni invadir sus márgenes blancos. La legibilidad y el escaneo con estas medidas quedan **NO VERIFICADOS** hasta probarlos.

## 8. Priorización para el 15-dic

Estimaciones de implementación y comprobación focalizada, no tiempos medidos. Filas con alcance compartido no se suman mecánicamente.

| Orden | Hallazgos / entrega | Impacto | Horas | Riesgo para cobro | Alcance |
|---|---|---:|---:|---|---|
| 1 | U07: conservar pedido y método completos | Alto | 6–10 | Alto | **Lógica de cuenta/dinero**; requiere pruebas de omisiones, correcciones y versión |
| 2 | U01–U03: estados separados, total grande y jerarquía | Alto | 5–8 | Bajo | Presentación/navegación; preservar cobros vivos |
| 3 | U05: progreso y recuperación de creación | Alto | 2–3 | Medio | Estado de solicitudes; preservar intento |
| 4 | U06, U08–U09: menos turnos, transcripción y recuperación | Alto | 6–10 | Medio–alto | Voz; toca compuerta de confirmación |
| 5 | U15–U17: pulgar, teclado, foco y reflujo | Alto | 4–7 | Bajo | Presentación/accesibilidad |
| 6 | U19–U20: pagador orientado a titular y acción | Alto | 2–4 | Bajo | Presentación/microcopy |
| 7 | U11: coordinar síntesis y avisos | Alto | 3–5 | Medio | Voz; invalidar confirmaciones interrumpidas |
| 8 | U13: no perder cuenta al guardar catálogo | Alto | 3–5 | Alto | **Catálogo y cuenta/dinero** |
| 9 | U12, U14: productos por voz desde cualquier sección | Medio | 6–10 | Alto | **Catálogo/precios**; después de U13 |
| 10 | U04, U21: textos y lectura de Reportes | Medio | 2–3 | Bajo | Presentación; conservar separación de importes |
| 11 | U18: conexión, última consulta y theme-color | Medio | 2–4 | Medio | Estado de conexión y presentación |
| 12 | U10: continuidad opcional entre ventas | Medio | 5–8 | Medio–alto | Sesión de voz; diferible |
| 13 | U18: instalación y vibración | Bajo | 3–5 | Bajo sin caché de pagos | Mejora progresiva; diferible |

Para esta entrega priorizaría **cuenta inequívoca, frases sin omisiones, QR y pagador claros, y confirmación robusta**. La conversación continua y la instalación pueden esperar. No corrí la suite del proyecto ni comprobé backend: esta auditoría demuestra conductas del cliente y del parser, no certifica las invariantes del servidor.