# Revisión del plan T8

Revisor: Codex (modelo: GPT-6; esfuerzo: high)  
Fecha: 2026-12-15 (America/Mexico_City)  
Hash revisado: 183d0ee6056c57fd3bafa2b4542c72700017897e  
esfuerzo: high · P0/P1/P2: 0/0/4

El hash pedido coincidió inicialmente con `candidate-plan.md`. El de `intent.md` es `aa4a63ccee8ece8a7d21f3660e1995a8209274f2`. Durante la revisión el candidato cambió a `6e86c2c528d8ecf0e143b9c0e9ec5066ccd96f98`. Las referencias al candidato en los hallazgos corresponden a la versión **183d0ee…**, conservada en scratch y comprobada nuevamente con `git hash-object`.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, ambas entradas y el código/pruebas citados. También las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md` y la regla de contenido no confiable. Se aplican las fuentes e invariantes de `docs/agentes.md:5` y `REVIEW.md:7`.

## Veredicto

La versión solicitada no contiene un cambio concreto que altere el significado del dinero ni ordene esconder un aviso que lo protege. Sin bloqueantes; cuatro P2 porque varios hitos no demuestran lo que afirman. Este veredicto **no cubre la ampliación posterior del candidato**.

«Registrar pago en caja» conserva la naturaleza de registro manual si permanece el rótulo «no verificado» exigido en `candidate-plan.md:21` y comprobado por `test/payment-methods.test.js:14`. El recibo D queda condicionado al estado confirmado del servidor (`candidate-plan.md:15`), como exige la selección actual de estado en `public/pay.html:130`. La frase sobre capturas se conserva completa (`candidate-plan.md:13`). Los textos de IA, dictado y foto que se colapsan son informativos; el aviso de cuenta abierta sigue visible por separado en `public/cashier.html:1262`.

## Bloqueantes (P0/P1)

Ninguno demostrado en la versión revisada. No se atribuye una rotura al código futuro por una carencia de pruebas del plan.

## Debería (P2)

1. **H1/H4b necesitan comprobar que los avisos de dinero se ven con los ⓘ cerrados.** `candidate-plan.md:25` y `candidate-plan.md:29` usan pruebas de contenido para sostener significado y reubicación. `test/money-copy.test.js:9` busca frases en el HTML completo; no comprueba visibilidad, contexto ni todos los avisos enumerados en el plan. En scratch añadí únicamente `.estado small { display:none !important; }` a ambas páginas: las 62 pruebas de dinero, estados, pagador, idioma, tokens y voz siguieron pasando, aunque se ocultaban los subtítulos que pinta `public/pay.html:115`. El escáner visual tampoco exige la presencia de esos avisos (`test-support/visual-check.mjs:29`). **Arreglo:** conservar la red actual y añadir casos de navegador que exijan avisos visibles, fuera de detalles cerrados, en espera, incidencias y fallo de consulta, incluidos los rótulos de simulación y registro manual.

   La extracción de la segunda frase de `#ayuda` requiere además adaptar conscientemente su contrato: el fixture lee un `<p>` exacto (`test/pay.test.js:13`), la prueba exige la frase del único celular dentro de ese elemento (`test/pay.test.js:33`) y `paint()` sustituye su contenido por `QR_FAILED` cuando falta el QR (`public/pay.html:155`). Añadir casos del nuevo detalle con QR válido, roto y estado pagado; mantener visible el «no vuelvas a pagar» del error. Lo mismo para el mensaje de navegador sin dictado que comparte `micNotice` (`public/cashier.html:1688`): es un estado, no el aviso informativo de privacidad.

2. **H2 no valida el acomodo ni la accesibilidad real del control de voz.** `candidate-plan.md:26` ejecuta pruebas con elementos simulados y sin CSS; incluso el caso de voz invoca directamente `onclick()` (`test/cashier-sale.test.js:333`, `test/cashier-sale.test.js:371`). Puede pasar con el micrófono oculto por un ancestro o fuera de la superficie visible. Mantener ids y handlers (`candidate-plan.md:16`) tampoco preserva selectores que dependen de su ubicación, como `public/cashier.html:146`. **Arreglo:** añadir al recorrido de navegador cuenta vacía → primera línea → cuenta vacía, verificando posición, tamaño, foco y botón Hablar/Detener utilizable; con voz simulada, confirmar un solo cobro y detener sin cobrar. La prueba física de voz puede seguir pendiente de Diego como declara el plan.

3. **H4 confunde presencia del bloque de movimiento reducido con su efecto.** La comprobación propuesta en `candidate-plan.md:28` ya pasaría antes del cambio: ambas páginas contienen el bloque (`public/cashier.html:33`, `public/pay.html:35`). No demuestra fundido, skeletons ni desactivación de movimiento nuevo. Además, `animation:none; transition:none` no neutraliza por sí solo el desplazamiento de `button:active` (`public/pay.html:16`); caja tiene una corrección específica en `public/cashier.html:141`. **Arreglo:** definir selectores y comprobar estilos efectivos con movimiento normal y reducido, incluido el toque activo. Comprobar que el fundido se dispara al cambiar de estado y no se reinicia con cada repintado periódico.

4. **El comando de H5 no ejecuta la matriz de tamaños y zoom anunciada.** `candidate-plan.md:30` promete móvil 390, escritorio y 200 %, pero invoca una sola corrida sin `--zoom 2`. El script usa zoom 1 por defecto (`test-support/visual-check.mjs:8`), conserva el ancho existente salvo al aplicar zoom (`test-support/visual-check.mjs:40`) y no abre los nuevos ⓘ. `connected-flow.mjs` comprueba importes, titular y estados (`test-support/connected-flow.mjs:31`), sin suplir esas vistas. **Arreglo:** especificar corridas separadas con anchos fijados y zoom explícito, informes distintos y gate para cada una; abrir/cerrar los detalles y revisar sus capturas, además de las dos capturas finales previstas en `candidate-plan.md:37`.

## NO VERIFICADO

- **Candidato posterior:** el archivo actual añade un barrido de unos 240 textos de caja, pagador, voz y correos (`candidate-plan.md:13`, hash `6e86c2c…`) y amplía H1 (`candidate-plan.md:26`). Es un cambio material respecto de la entrada solicitada; requiere revisión de esa nueva versión y de sus textos/guía. Este informe no permite darlo por revisado.
- **Implementación:** se revisó un plan. No existe aquí evidencia de los textos finales, el acomodo D, las animaciones o los detalles implementados. Las pruebas actuales no certifican esos resultados futuros.
- **Verificación completa:** `node --test` sobre la copia base en scratch terminó con **142/142** pruebas correctas. El experimento separado de ocultación terminó con **62/62**; demuestra una brecha de cobertura, no una rotura presente del repo. Scratch: `/private/tmp/t8-plan-review-6hpk264s/` (`node-baseline.log`, `mutation-hidden-warnings.log`, `candidate-plan-reviewed.md`). No se ejecutó `sh scripts/py-test.sh`; el comando completo requerido por `CLAUDE.md:4` queda pendiente.
- **Render, dispositivos y producción:** no ejecuté CDP, la matriz visual ni el recorrido conectado. Tampoco voz física, pago real, barrido de secretos, despliegue, humo o reversa. No se accedió a producción. Las comprobaciones H5/H6 y la compuerta de `candidate-plan.md:34` siguen pendientes de implementación y ejecución.
