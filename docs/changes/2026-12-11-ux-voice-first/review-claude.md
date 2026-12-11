# Análisis UX/UI móvil y voz · informe de Claude (implementador)

Fecha: 2026-12-11 · Rol tomado: auditor de producto independiente, no quien construyó la caja. Método: pantallas reales de la caja y del
pagador en un marco de 390 px (arnés local con pey simulado), mediciones en el DOM, contraste calculado y lectura de `cashier.html`,
`pay.html` y `voice.js`. Referencias de aitmpl leídas como material de consulta, sin instalar nada: `development-team/ui-ux-designer`,
`web-tools/accessibility` (listas de verificación de jerarquía, zona del pulgar, patrones de interfaz con IA, WCAG 2.2). Segunda opinión
a ciegas: `review-codex.md`.

## 1. Lo medido (hechos)

| Medida | Resultado |
|---|---|
| Alto de la caja con una venta armada | 1503 px (≈ 2 pantallas de celular) |
| Tras crear el cobro | el ticket con el QR se apila **arriba** del formulario de «Nueva venta»; el formulario sigue visible debajo |
| Objetivos táctiles < 44 px | uno: el «−» de la línea (39×44) |
| Texto < 14 px | 7 elementos (13.6 px ×6, 12 px ×1): ayudas, avisos y rótulos |
| Contraste | texto secundario 5.5–6.8:1 (AA); botón primario 4.84:1 (AA); bordes de campo 3.46:1 (AA no textual) |
| Accesibilidad base | foco visible 3 px, `prefers-reduced-motion`, `aria-live` sin repetir, etiquetas en botones: **bien hecho** |
| Metadatos móviles | sin `theme-color`, sin manifest (no instalable), 4 `input` sin `name` |
| Imágenes / ilustración | ninguna; solo el sello «YA CAYÓ», el borde dentado del ticket y emojis |
| Voz | `interimResults = false` (no se ve nada hasta que termina de hablar); un `SpeechRecognition` nuevo por turno; el micrófono es un botón dentro de un recuadro punteado, a ≈ 110 px del borde superior |

Conclusión objetiva: **la base de accesibilidad es sólida; lo que falla es jerarquía, ritmo y que la voz no es la protagonista.** No hace
falta rehacerlo: hace falta recomponerlo.

## 2. Por qué se siente «lineal, sin chiste»

1. **Todo pesa lo mismo.** Cabecera oscura, tarjeta blanca, recuadro punteado rosa y otra tarjeta punteada («Otro monto»): cuatro capas de
   borde para una sola tarea. Nada dice «esto es lo importante».
2. **El número de la venta no es el héroe.** Al armar la cuenta el total es una línea de 0.9 rem en gris (`Total: $100.00 · en prueba CoDi
   cobra $0.01`); en el ticket sí es grande (2.3 rem), pero para entonces ya se cobró. Lo que el cajero y el cliente miran no es lo más grande.
3. **El color de marca solo aparece en botones y en la pestaña activa.** El resto es lavanda y gris: seguro, pero sin personalidad. El mejor
   activo (el sello «YA CAYÓ» con su animación) aparece solo al final.
4. **Microcopy de ingeniería.** «confirmado por el servidor», «no verificado», «Armar la cuenta», «Por reglas, sin IA», «Otro monto»,
   «en prueba CoDi cobra $0.01», «Pagó de otra forma». Es honesto, pero habla del sistema y no de la persona. Tres avisos de privacidad largos
   viven dentro del flujo, a la altura del botón principal.
5. **La voz parece una función extra.** El micrófono comparte espacio con un campo de texto, «Agregar», cuatro botones de producto y un
   párrafo de privacidad de tres líneas. El flujo que mejor encaja con «decirle a una persona que necesito cobrar» es lo que menos se ve.
6. **Estados sin cierre.** Tras pagar, «Compartir enlace de pago» sigue visible; «Nueva venta» queda bajo el pliegue; en Reportes y Productos
   el mismo bloque de gris sin ilustración ni vacío con intención.
7. **Casi no hay movimiento con propósito.** Solo el sello, la barra del QR y un `scale(.99)` al presionar. Agregar un producto, cambiar el
   total o escuchar no tienen respuesta visible.

## 3. Flujo de cobro hoy (toques y turnos)

- **Botones:** abrir caja → tocar N productos (1 toque por unidad) → «Cobrar con CoDi» → mostrar QR. Mínimo 3 toques con un producto, sin contar
  desplazar la pantalla para llegar a «Cobrar» (queda en la segunda pantalla).
- **Voz:** tocar «Hablar» → «¿Qué hay que cobrar?» (voz) → decir el pedido → «Son $75. ¿Algo más o cómo paga?» → decir el método → «Para cobrar con
  CoDi, di: confirmo» → decir «confirmo». **3 turnos de voz y 3 síntesis largas**, cada turno con un reconocimiento nuevo (el navegador vuelve a
  inicializar el micrófono y, en Android, vuelve a sonar el aviso). Una frase natural como «dos cafés con CoDi» **se rechaza** (`mixed`: «No
  entendí: di el método o “quita…”»).
- La confirmación hablada exige exactamente la palabra «confirmo» (un «sí» no confirma: decisión de seguridad documentada en el código). Es
  correcta para dinero; el costo es un turno completo más.

## 4. Propuesta: modo mostrador, voz primero

**Idea central:** la pantalla de Cobrar es una conversación con un ayudante, no un formulario con un micrófono. Un solo control grande de voz,
el total como protagonista y los productos como atajos táctiles de respaldo.

### 4.1 Composición (celular de 390 px)
```
┌────────────────────────┐
│ Ya Cayó          🔊    │  cabecera compacta (theme-color igual)
├────────────────────────┤
│  Nueva venta           │
│  $75.00                │  total 3 rem mono, cuenta rodando
│  2 cafés · 1 pan       │  líneas con − y +, 44 px
│  «dos cafés y un pan…» │  transcripción en vivo (interim)
├────────────────────────┤
│ [Café][Pan][Jugo]  →   │  atajos horizontales (respaldo táctil)
│      ( 🎙 )            │  orbe de voz 144 px, zona del pulgar
│ Cobrar · Efectivo ·Transf│ solo cuando hay total
└──[Cobrar][Reportes][Productos]┘
```
- Orbe con 4 estados visibles: reposo («Toca y dime qué cobrar»), escuchando (anillo que respira + transcripción en vivo), entendiendo
  (puntos), hablando (ondas). El mismo orbe se acopla a la barra inferior en las tres pestañas: «hablar» es posible desde cualquier pantalla.
- Una sola superficie: se eliminan los recuadros punteados anidados; el punteado queda solo para el QR (donde tiene sentido).
- Tras crear el cobro, la pantalla pasa a modo QR a pantalla completa (QR grande, total, cuenta regresiva) con «Nueva venta» fija abajo; al
  caer el pago, el sello ocupa la pantalla y el siguiente cobro queda a un toque (o a una voz).

### 4.2 Guion ideal (el cobro como conversación)
> Cajero: «dos cafés y un pan con CoDi»  →  en pantalla ya se arma el ticket mientras habla.
> Sistema (voz corta): «75 pesos con CoDi. ¿Cobro?»  →  Cajero: «cobra» (o «confirmo»).
> Sistema: «Listo, el QR está en pantalla.»  →  paga el cliente  →  «Ya cayó. ¿Siguiente?»

De 3 turnos a 2 en el caso común y a 1 si el cajero ya sabe cómo funciona (la frase completa se acepta). Cambios necesarios:
1. **Pedido y método en una frase** (hoy `mixed` se rechaza): partir la frase, armar el ticket y retener el método como propuesta.
2. **Confirmación corta**: aceptar «confirmo» y «cobra» (y «dale»); **no** un «sí» suelto, para no romper la regla vigente. *Decisión de riesgo de Diego.*
3. **Transcripción en vivo** con `interimResults = true`: se ve lo que se entiende mientras se habla (percepción de rapidez y confianza).
4. **Un reconocimiento por conversación**, no por turno, donde el navegador lo permita; el micrófono sigue abierto solo mientras se ve «Escuchando».
5. **Respuesta hablada corta** y opción «solo pantalla» (sonido y vibración en vez de síntesis) para mostradores ruidosos.
6. **Corrección natural**: «mejor tres cafés», «sin el pan», «agrega un jugo» (hoy cubre «quita/agrega»; falta «mejor/en vez de»).
7. **Entre ventas**: tras «Ya cayó», pregunta «¿Siguiente?» y reabre la escucha una sola vez; sin gesto nuevo el navegador no lo permite, así que el
   primer toque del turno sigue siendo manual. Límite declarado, no una promesa de manos libres.

### 4.3 Productos por voz (agregar, modificar, eliminar)
Hoy existe y es bueno en lo seguro (todo-o-nada, lee el cambio, «guarda los cambios»), pero vive en la pestaña Productos y dobla la
fricción: dictar → oír → decir «guarda los cambios»; además guardar **vacía la cuenta abierta**.

Propuesta:
- **Un solo micrófono entiende dos tipos de frase** (enrutador de intención): venta («dos cafés con CoDi») o catálogo («sube el café a 28»,
  «agrega té a 20», «quita el jugo», «cambia pan dulce a 18»). Funciona desde Cobrar sin cambiar de pestaña.
- **Hoja inferior** con la diferencia: línea verde (nuevo), ámbar (cambia de $30 a $28), tachada (quita). Voz: «Cambio el café a 28 y quito el jugo.
  ¿Confirmo?» → «confirmo» guarda.
- **Deshacer 10 s** tras guardar («Café volvió a $30»). Con deshacer, una sola confirmación es suficiente; sin él, se conservan las dos.
- **Guardar no vacía la cuenta**: solo se quitan las líneas de productos eliminados o se reprecia (*toca lógica de caja; requiere decisión*).
- Foto del menú (ya existe) se queda como atajo; el resultado entra a la misma hoja.

## 5. Dirección visual (valores concretos)

Conservar: rosa de marca `#d6246e`, el sello «YA CAYÓ», el ticket con borde dentado, el total monoespaciado. Cambiar:

| Elemento | Hoy | Propuesta |
|---|---|---|
| Fondo | lavanda plano `#e9e6f2` | degradado vertical `linear-gradient(#f4f1fb, #e9e6f2)`; superficie de tarjeta única, sin recuadros punteados anidados |
| Total al armar | 0.9 rem gris | `font:800 3rem/1 var(--mono)`; cada cambio anima 160 ms (escala 1.04→1) |
| Orbe de voz | botón rectangular 100 % | círculo 144 px, `box-shadow: 0 8px 24px rgba(214,36,110,.35)`; escuchando: anillo `@keyframes respira` 1.4 s (escala .96–1.06) |
| Líneas del ticket | lista pequeña gris | fila 56 px con `−` / cantidad / `+` de 44 px; entra con `translateY(-6px)→0` en 160 ms |
| Atajos de producto | rejilla 2 columnas | carrusel horizontal con ajuste al deslizar (`scroll-snap-type:x mandatory`), chips de 48 px con la cantidad en una insignia |
| Cabecera y barra | oscura + 3 pestañas | misma cabecera, `theme-color #1d1a2f`; el orbe se acopla al centro de la barra (flotante de 64 px) |
| Pantalla de QR | tarjeta con QR de 240 px | QR 300 px a pantalla casi completa, brillo de pantalla sugerido, contador grande; «Compartir enlace» solo si espera |
| Éxito | sello + texto | sello (se conserva), vibración `navigator.vibrate(40)`, confeti mínimo de 6 partículas CSS (sin librería), `prefers-reduced-motion` lo apaga |
| Vacíos | texto gris | ilustración SVG de una línea (sin imagen externa) y una acción: «Aún no hay cobros. Di “cobra un café”.» |
| Tipografía | `system-ui` + `ui-rounded` + mono | **mantener**: una fuente propia exige `font-src` en la CSP y ≈ 25–40 KB por la Lambda; la jerarquía rinde más que la fuente. Opcional al final: una fuente variable autoalojada solo para cifras y títulos |

Imágenes: no hacen falta fotos. Una ilustración SVG para el estado vacío, un glifo propio del orbe y, si hay tiempo, un ícono de aplicación
(180/512 px) para el manifest. Ningún recurso externo (la CSP es `default-src 'none'`).

## 6. Microcopy (de sistema a persona)

| Hoy | Propuesta |
|---|---|
| Armar la cuenta · Por reglas, sin IA | Dime qué cobrar *(el rótulo «sin IA» pasa a un icono de información: se conserva la declaración honesta)* |
| Tu navegador procesa la voz (Chrome usa un servicio de Google) y solo escucha mientras ves «Escuchando». | línea de una frase bajo el orbe + «Más información» en una hoja (el texto completo no se pierde) |
| ✔ Ya cayó el pago · confirmado por el servidor | Ya cayó. $75.00 recibidos |
| Cobro confirmado. Listo para la siguiente venta. | ¿Siguiente cobro? |
| Pagó de otra forma | Pagó en efectivo o transferencia |
| Otro monto | Cobrar un monto libre |
| Efectivo y transferencia quedan registrados como no verificados. | Se registra, pero el banco no lo confirma |
| Salir / Usar otra cuenta (siempre visibles) | «Salir» dentro de un menú de cuenta; «Usar otra cuenta» solo en la pantalla de entrada |

## 7. Pagador y primera vez de un jurado

- El pagador ya tiene lo esencial (titular, monto, QR, vencimiento, instrucciones plegadas). Mejoras de bajo riesgo: QR más grande,
  vencimiento en una línea legible («Vence en 05:58»), el paso «¿Aún no tienes CoDi?» como tres pasos visibles en vez de plegado, y la
  confirmación con el mismo sello y vibración que la caja.
- La pantalla de entrada es una tarjeta pequeña arriba a la izquierda con dos botones, sin explicar el producto. Propuesta: una línea de valor
  («Cobra hablando. El pago lo confirma el servidor.»), el orbe en reposo como invitación, «Usar otra cuenta» bajo un enlace discreto. Es lo
  primero que ve un jurado.

## 8. Móvil y accesibilidad (lista corta)

- Añadir `theme-color`, `manifest` e íconos (instalable, sin barra del navegador: más pantalla y aspecto de aplicación). Requiere servir dos archivos más desde el router.
- `name` y `autocomplete` correctos en los 4 `input`; `inputmode="decimal"` ya está.
- Subir el texto secundario de 13.6 px a 14–15 px; área táctil del «−» a 44×44.
- Anunciar con `aria-live` el total y la transcripción (hoy el lector no oye lo que se armó por voz).
- Orbe: botón real con `aria-pressed`, etiqueta cambiante («Hablar» / «Detener») y atajo de teclado (barra espaciadora) para escritorio.
- «Salir» y «Vaciar» sin confirmar (hallazgo abierto de la revisión del 11-dic): «Vaciar» con deshacer de 5 s; «Salir» con confirmación en el menú.
- Probar con 200 % de texto y VoiceOver/TalkBack antes de grabar el video.

## 9. Priorización

| # | Cambio | Impacto | Esfuerzo | Toca dinero |
|---|---|---|---|---|
| A1 | Jerarquía: total grande, una sola superficie, líneas 56 px, tab/cabecera | Alto | 4–5 h | No |
| A2 | Microcopy (tabla 6) y avisos de privacidad en hoja | Alto | 2 h | No |
| A3 | Pantalla de QR y éxito (tamaño, sello, vibración, sin «Compartir» tras pagar) | Alto | 3 h | No |
| A4 | `theme-color`, `name`, 14 px, «−» de 44 px, `aria-live` del total | Medio | 1.5 h | No |
| B1 | Orbe + estados + transcripción en vivo (`interimResults`) | Alto | 4 h | No |
| B2 | Pedido + método en una frase; correcciones «mejor/en vez de» | Alto | 4 h | Sí (parsing del cobro) |
| B3 | Confirmación corta («cobra»/«confirmo»/«dale») | Alto | 1 h | **Sí (regla de seguridad)** |
| B4 | Un reconocimiento por conversación, «¿Siguiente?», modo «solo pantalla» | Medio | 4 h | Sí (flujo de voz) |
| C1 | Enrutador de intención venta/catálogo en el mismo micrófono | Alto | 4 h | Sí (catálogo) |
| C2 | Hoja de cambios + una confirmación + deshacer 10 s | Alto | 4 h | Sí (guardar catálogo) |
| C3 | Guardar sin vaciar la cuenta abierta | Medio | 3 h | **Sí (cuenta abierta)** |
| D1 | Manifest e íconos, menú de cuenta, pantalla de entrada | Medio | 4 h | No |
| D2 | Fuente propia autoalojada | Bajo | 2 h | No |

Total ≈ 40 h de ingeniería con pruebas. Entrega 15-dic 23:59 y video 13–14 dic: **A completo y B1–B3 entran antes del video; C y D, solo si
Diego lo decide**, porque cada pieza de C toca el guardado del catálogo.

## 10. Riesgos y decisiones para Diego

1. **Congelamiento.** Esto levanta el congelamiento de la caja del 10-dic («no se itera más sobre la voz»). Hay que decidir hasta dónde, con el video ya agendado.
2. **Palabra de confirmación.** ¿Se acepta «cobra» y «dale» además de «confirmo»? Un «sí» suelto no se propone (la decisión actual evita que una respuesta a una pregunta cualquiera cobre).
3. **Guardar sin vaciar la cuenta** y **deshacer** en el catálogo: cambia el contrato `catalogVersion` entre la caja y el servidor (pruebas nuevas).
4. **Micrófono continuo.** Mantener «escucha solo mientras se ve “Escuchando”» (la promesa de privacidad vigente); sin ella, un micrófono abierto entre ventas no es defendible ante el jurado.
5. **Honestidad del aspecto de producción:** rótulos de lo simulado se mantienen (ver «Errores frecuentes» del `CLAUDE.md`).
6. **Regresión:** cada cambio de voz necesita su prueba en `node --test` (parseo) y captura real; la vuelta atrás es desplegar el commit anterior.
