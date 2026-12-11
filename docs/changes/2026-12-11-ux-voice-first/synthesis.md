# Síntesis · experiencia moderna y por voz primero

Índice: [intent.md](intent.md) manda (lo pedido). Antecedentes: [review-claude.md](review-claude.md) (medido en pantallas reales de 390 px) y
[review-codex.md](review-codex.md) (a ciegas, por lectura de código y comprobaciones del parser; 21 hallazgos U01–U21). Aún no hay `plan.md`.

## Coincidencias (ambos informes, sin contradicción)
- La base de accesibilidad es buena (contraste, 44 px, foco, movimiento reducido); el problema es **jerarquía, ritmo y que la voz no protagoniza**. Contraste verificado por ambos: 4.84:1 y 6.75:1.
- El total al armar la cuenta es lo menos visible (`cashier.html:490`); hay demasiadas cajas del mismo peso (recuadro punteado dentro de tarjeta); el microcopy es de ingeniería.
- El cobro por voz son 3 turnos hablados + 1 toque; la pantalla no muestra lo que se entiende (`interimResults = false`); entre ventas la voz termina.
- Conservar: rosa de marca, sello «YA CAYÓ», ticket dentado. No hacen falta fotos; sí un estado vacío con intención.
- Productos por voz ya existe y es seguro (todo-o-nada, lee el cambio, «guarda los cambios»), pero vive en otra pestaña y **guardar vacía la cuenta abierta** (`clearTicket`).

## Hallazgos nuevos de Codex que se incorporan
- **U07 (verificado con `parseIntent`):** `«codi y un pan»` en el paso de método devuelve solo `{method:'codi'}`: **el pan se pierde sin aviso** y luego se pide «confirmo» sin releer el total. Es un defecto de cobro, no de estilo. `«dos cafés y en codi»` en `next` se rechaza (`mixed`); `«agrega té a 20 y cambia té a 25»` falla completo.
- U01 dos ventas compiten por la pantalla (el ticket anterior domina); U05 sin progreso al crear el cobro; U09 un fallo de reconocimiento cancela el intento con mensajes genéricos;
  U11 los avisos de pago pueden cancelar una lectura de confirmación (`speechSynthesis.cancel()`); U16 teclado y `viewport-fit`; U17 foco perdido al reconstruir el menú y `aria-live` demasiado ancho;
  U19 el pagador que abre el enlace en su propio celular no tiene salida; U20 el titular queda pequeño y se muestra el texto crudo del QR si falta la imagen; U21 «Total de hoy» mezcla CoDi confirmado con efectivo sin verificar.

## Desacuerdos y cómo se resuelven
| Tema | Claude | Codex | Resolución recomendada |
|---|---|---|---|
| Confirmación hablada | aceptar «cobra» y «dale» además de «confirmo» | **no relajarla**; reducir turnos con una sola recapitulación | **Codex.** Se mantiene solo «confirmo» (decisión vigente; `«sí»` y `«cobra»` dan `unknown`). Los turnos se recortan uniendo pedido+método+recap, no aflojando la palabra. Se retira B3 del alcance. |
| Orbe de voz animado | anillo que respira y ondas | indicador estático, sin onda ficticia de volumen | **Codex** para estados de reconocimiento (no se simula audio); se conserva un anillo estático que cambia de color/texto por estado. |
| Confeti | 6 partículas CSS | sello una vez, 320 ms | **Codex.** Sin confeti: el sello ya es el momento. |
| Mic acoplado a la barra | orbe flotante central | barra contextual sobre las pestañas con total y acción ≥ 56 px | **Fusión:** barra inferior contextual con total, orbe y la acción dominante («Hablar» → «Cobrar $75 con CoDi»). |
| Catálogo desde Cobrar | un enrutador de intención + guardar con deshacer 10 s | comandos con prefijo «en productos…», guardado diferido hasta cerrar la venta | **Codex en el guardado** (no tocar la cuenta abierta: el cambio queda preparado y se guarda al cerrar/vaciar la venta); el prefijo explícito evita ambigüedad con «quita un café». Deshacer queda para después. |
| PWA/manifest | media | baja, solo con manifest e íconos completos | **Codex:** `theme-color` ya; manifest/íconos solo si sobra tiempo. |
| Fuente propia | opcional al final | no la propone | se descarta (CSP y bytes). |

## Mapa hueco → paso del plan → verificación (para el plan.md)
| Hueco | Hito propuesto | Verificación |
|---|---|---|
| Pérdida de partes del pedido, frases naturales (U07) | H1 interpretación conjunta pedido+método+correcciones; si queda texto sin resolver, se pregunta | `node --test` (nuevas pruebas de `parseIntent`; falla hoy con «codi y un pan») |
| Jerarquía, una superficie por momento, total grande, barra contextual (U01–U03, U15) | H2 presentación de la caja | capturas de 390 px antes/después; medición de altura y toques |
| Voz: transcripción en vivo, estados, recuperación, un solo recap (U06, U08, U09, U11) | H3 flujo de voz | pruebas del flujo con reconocimiento simulado; captura de cada estado |
| Progreso del cobro, conexión, teclado, foco, `aria-live` (U05, U16–U18) | H4 estados y accesibilidad | prueba con teclado y lector (VoiceOver) + capturas |
| Pagador y Reportes (U19–U21) | H5 pagador, entrada y reportes | capturas; `node --test` de las páginas |
| Catálogo por voz global con guardado diferido (U12–U14) | H6 (opcional, después del video) | pruebas del flujo de catálogo; cuenta abierta intacta |

## Decisiones de Diego (2026-12-11)
1. **Alcance:** avanzar con todo lo posible (H1–H6), sin atarse al tiempo; el orden sigue siendo H1 primero.
2. **Confirmación hablada:** Diego pregunta si limitarla a «confirmo» es demasiado estrecho para quien habla de forma casual. Abierta; ver «Vocabulario» abajo. Se decide al aprobar el plan.
3. **Catálogo:** guardado **diferido** (el cambio queda preparado y se guarda al cerrar o vaciar la venta).
4. **Ritmo:** seguir hasta que se agote la cuota de Codex y esperar su reinicio para continuar; una pasada de revisión por hito.

## Vocabulario (respuesta a la decisión 2)
- Crear un cobro CoDi no mueve dinero: lo mueve el cliente al pagar. El costo de una confirmación falsa es un QR vivo equivocado (sin cancelación, 360 s) o un registro manual de efectivo/transferencia. Por eso aflojar la palabra tiene riesgo acotado, pero no nulo.
- **Dos capas distintas.** (a) *El pedido* es donde importa el habla casual («échame dos cafecitos», «un refresco para el niño»): ahí ya se acepta casi cualquier frase porque lo entendido se ve en el ticket antes de cobrar, y la IA cubre lo que las reglas no. (b) *La confirmación* es el único punto que no debe depender de interpretación.
- **Propuesta para la confirmación:** una lista cerrada de verbos de acción explícitos —«confirmo», «confirmado», «cobra», «cóbralo», «cóbrale», «cobrar»— válidos solo en los 15 s tras oír el total y el método, y solo si la cuenta no cambió. **Se excluyen** las palabras de asentimiento que se dicen a cada rato en un mostrador («sí», «ok», «va», «dale», «claro», «aja»): la clienta o el cajero las dicen conversando y cobrarían solos. La caja diría «Di cobra o confirmo», de modo que quien habla casual recibe la palabra a mano. El botón grande «Cobrar $75 con CoDi» sigue siendo la vía sin vocabulario.
- **Habla casual en los productos:** alias por producto («cafecito», «refresco») sería un cambio de catálogo en el servidor: candidato de H6, no de H1–H5.
