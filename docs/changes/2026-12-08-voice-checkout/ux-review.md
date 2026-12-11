# Revisión UX/UI de la caja y la página del pagador (8-dic)

Rol: diseño de producto, celular primero (390×844). Base: `public/cashier.html`, `public/pay.html` y capturas locales con datos simulados. Escritorio visto a 1280 px. **Sin verificar:** celular real, teclado en pantalla, lector de pantalla.

Estado: **propuesta, sin aprobar.** Complementa `plan.md` §7.

## Diagnóstico

La caja se lee como una consola de pruebas: mezcla la tarea del cajero con explicaciones técnicas, métricas del proyecto y avisos repetidos. El cajero necesita tres cosas: armar la cuenta, cobrar y saber si ya puede entregar.

## P1 · Estorban el cobro o inducen errores

| # | Hoy | Propuesta |
|---|---|---|
| 1 | Al entrar se abre solo el último cobro; ocupa toda la pantalla y la captura queda debajo | Cobrar abre en la cuenta nueva. El QR aparece al cobrar o al tocar un cobro; se cierra con «Volver». Un cobro vivo se avisa con una franja arriba |
| 2 | Dos pares iguales «Pagó en efectivo / por transferencia»: uno cambia el QR vivo, otro registra la cuenta nueva | Nunca en la misma pantalla. Sobre el QR: un solo «Pagó de otra forma» que abre las dos opciones |
| 3 | «＋ Nuevo cobro» no cierra el anterior e intenta enfocar un campo dentro de un bloque cerrado | Lo sustituye «Volver», que sí regresa a la cuenta |
| 4 | Cada venta se ve como «$0.01»; el total real va en letra chica | Cifra grande = total de la cuenta. Al lado, siempre: «Prueba: CoDi cobra $0.01» |
| 5 | Botón gigante deshabilitado «Entregar · sin pago confirmado» | «Entregar» aparece solo con el pago confirmado; antes, el estado lo dice |
| 6 | Dos botones principales («Proponer cobro» y «Cobrar con CoDi») y «Hablar» como secundario | Hablar es el principal de la captura; escribir queda al lado con «Agregar». Cobrar y total, fijos abajo |
| 7 | La cuenta aparece debajo de los productos, sin «+», con «Vaciar» suelto | Cuenta con − cantidad +, total grande, «Vaciar» como enlace |

## P2 · No deben estar en un producto final

| Quitar o cambiar | Por qué |
|---|---|
| Sección «Métricas» completa (incluye «3 cronometrajes manuales… en la demo») | Es material del pitch; va al video y a la descripción |
| «Recomendación al vendedor», comisión evitada y bono | Supuesto sin verificar en el momento de cobrar |
| «Transacciones: 0 · entregas: 0» | Dato de depuración |
| URL cruda «Enlace del pagador» | Botón «Compartir enlace de pago» (compartir del celular, o copiar) |
| «Reconciliar ahora» | «Revisar pago», solo si está esperando o vencido |
| «Voz activada» (se confunde con «Hablar») | Icono «Avisos con sonido» en el encabezado |
| «Caja 1 · perfil de ejemplo» | Quitar; sin perfil ficticio no hay qué rotular |
| «Agente de captura» + «IA: OpenRouter · mistralai/mistral-nemo (con respaldo por reglas)» | «Con IA» o «Por reglas, sin IA», siguiendo lo que diga el servidor en cada propuesta (`notice`), también cuando la IA falla |
| «Los precios salen del catálogo del servidor… Máx. 3 cobros vivos… pey no ofrece reembolso por API» | Mostrar cada regla solo cuando aplica (el error del 4.º cobro ya existe) |
| «tope de la demo: $50» (`router.py:317`, `catalog.py:111` y `:187`; fijado en `backend/tests/fixtures/catalog.json`) | «El máximo por cobro es $50» |
| «usa Chrome de escritorio» cuando no hay voz | «Este navegador no permite dictar. Toca los productos.» |
| «Esperando confirmación del servidor» | «Esperando el pago». En pagado se conserva «Confirmado por el servidor»: es el diferenciador |
| «Cobro manual · concepto y monto a mano, fuera del catálogo» | «Otro monto» |
| Pagador: «Ilustraciones genéricas propias, sin marcas… no verificado por banco» | «Los pasos pueden variar según tu banco.» |

**Se quedan** (honestidad y privacidad), más cortos y una sola vez: modo de prueba $0.01; «no verificado» en efectivo y transferencia; «Por reglas, sin IA»; «OpenRouter recibe el texto: sin datos personales», visible junto a la captura. El aviso de que el navegador procesa la voz puede plegarse junto al micrófono.

## P3 · Pulido

- «Corte del día» muestra dos flechas (la nativa y la propia).
- «2 Cafés» → «2 cafés».
- Productos: encabezados «Producto / Precio», «$» visible, y avisar que «Guardar» vacía la cuenta solo si hay una.
- Pagador: sangría de los pasos con icono; texto de ayuda en dos frases.
- Confirmaciones con diálogo propio en vez de `confirm()` del navegador.
- Foco del teclado al reconstruir la lista (pendiente anterior).

## Revisión mecánica

| Check | Resultado |
|---|---|
| Sin rayas «—» visibles | **Falla**: valor vacío en caja (recomendación, métricas) y pagador (monto). Se corrige con P2 |
| Botones en una línea a 1280 px | **Falla**: «Pagó en efectivo» y «Pagó por transferencia» se parten. Se corrige con P1 |
| Rejillas sin celdas sobrantes | Pasa |
| Hero en la primera pantalla | No aplica |
| Contraste AA | Pasa (texto 4.7:1 o más; botón deshabilitado y borde de campo 3.46:1) |

Además, en escritorio «Corte del día» queda arriba de «Nuevo cobro» (no tiene fila en la rejilla).

## Navegación

Tres pestañas abajo (aprobadas): **Cobrar** (cuenta; QR y estado encima cuando hay uno abierto), **Ventas** (cobros de hoy, corte), **Productos** (editor y «Otro» ajustes). «Otro monto» queda como enlace en Cobrar.

## Orden y alcance

1. Textos y componentes de P2 (9-dic): casi todo es borrar; lo que más cambia la impresión de producto.
2. P1 y pestañas (9–10-dic): lo más caro, reordena el script.
3. 🎙 de precio y H3, cuenta por voz (10–11-dic).
4. H4, foto del menú (11-dic): es el punto 1 del alcance aprobado.
5. P3 solo si sobra antes de congelar el 12.

Está muy cargado. Si no alcanza, propongo que caiga en este orden: P3, las pestañas (queda la página única reordenada con P1) y el 🎙 de precio (se corrige a mano; el criterio 1 admite «a mano o por voz»).

Se mantienen sin cambio las pruebas que fijan decisiones: enlace `/pay/`, aviso «OpenRouter recibe el texto», sin `innerHTML` con datos y el bloque de la cuenta que la prueba ejecuta aislado.

## Decide Diego

- **Métricas y recomendación:** quitarlas de la app (recomendado) o dejarlas plegadas en Ventas por si el jurado las busca (Impacto 25 %).
- **Total grande en modo de prueba (P1-4):** coincide con lo pedido el 8-dic, pero la cifra grande no es la cobrada; el rótulo va pegado a ella. El pagador sigue viendo $0.01.
- **H4 (foto del menú):** mantenerla el 11-dic con la línea de corte de arriba, o recortarla.

## Segunda ronda (8-dic)

Diego: «tal vez en lugar de métricas cambiamos el apartado a reportes y generamos gráficas»; «tener un ambiente de prueba o test donde tenga la etiqueta [...] en ambiente producto lo quitamos para manejar el valor real siempre»; «Veamos que componente hace sentido mantener»; «¿No es más factible y sin tanta fricción un comando de voz general [...]?».

- **Reportes** (sustituye a Ventas y Métricas; decidido el rumbo, contenido propuesto): total de hoy, barras por método (confirmado aparte de «no verificado»), productos más vendidos, excepciones y cobros recientes. Barras en CSS, solo hoy. Ventas por hora e histórico quedan después.
- **Modo de prueba** (decidido): el rótulo de $0.01 solo existe con `chargeMode` de prueba, que el servidor ya expone; en real se muestra y cobra el total. La instancia publicada sigue en prueba (CLABE de prueba, jurado).
- **Voz en Productos** (propuesto, sustituye al 🎙 por fila): un solo comando para agregar, cambiar precio y quitar. Por reglas; muestra los cambios en el borrador y escribe «Guardar» con un toque. Si el producto es ambiguo o no existe, no cambia nada. Es catálogo, no inventario (fuera de alcance).
- **«Entregar»** (por decidir): el intent describe pago después de recibir; ahí el botón sobra.
