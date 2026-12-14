# Revisión profunda de UX, usabilidad y diseño visual de toda la solución

- **Pidió:** Diego · 2026-12-14 · chat (Claude Code)
- **Por qué es mediano:** más de medio día, y cada tanda se despliega a producción (AWS) antes de la entrega del 15-dic 23:59.

## Lo que se pidió
> «Seguimos teniendo muchas mejoras visuales por hacer, que skill o herramientas actuales podemos utilizar para mejorar nuestra experiencia de usuario y usabilidad, mejorar colores y componentes visuales, textos y otros componentes utilizados dentro de la app»
>
> «No nos preocupemos por el tiempo, hagamos una revisión profunda para mejorar toda la solución y no solo enfocarnos en partes de la solución»

Decisiones de Diego en la misma conversación (con sus palabras de elección):
- Despliegue: «Desplegar por tandas pequeñas antes», cada tanda con PR, revisión de Codex, su aprobación y `cdk deploy`. Reconoce que «arriesga la versión que verá el jurado».
- Alcance: «Rediseño completo permitido»: paleta, tipografía, componentes, orden de pantallas y flujos de la caja y del pagador, sin tocar las reglas de pago del servidor.
- Insumo: auditorías con las skills (`web-design-guidelines`, `ui-mechanical-check`, `emil-design-eng`) y capturas a 390 px del emulador Android.

## Qué cuenta como terminado
- **Inventario y auditoría de toda la solución:** recorrido, estados de carga/error/vacío y evidencia antes/después a 390 px de caja (Cobrar, «En espera», Reportes con y sin datos, Productos con captura asistida y edición, registros manuales), pagador `/pay/:token` (pendiente, pagado, vencido, tardío, duplicado, importe distinto) y acceso (incluida sesión vencida). Lo excluido se justifica por escrito.
- **Dirección visual escrita** (paleta, tipografía, componentes, tono del texto) aplicada de forma consistente en caja, pagador y acceso, con umbrales: contraste ≥ 4.5:1 en texto y ≥ 3:1 en controles y bordes de estado; foco visible y operación con teclado; ningún estado se distingue solo por color; objetivos táctiles ≥ 44 px; legible con texto ampliado al 200 %; sin recortes de montos, avisos ni acciones críticas en 360, 390 y 430 px.
- **Por tanda desplegada:** `sh ~/.claude/bin/verify` en verde con pruebas para la lógica tocada, evidencia reproducible en caja **y** pagador de creación, monto y titular, QR, confirmación y entrega única, y de los estados vencido, tardío, duplicado, importe distinto, fallo de consulta, creación incierta recuperada y respuestas fuera de orden cuando la tanda los afecte; `sh scripts/py-test.sh --smoke https://pey.drkingsia.com` en verde; y Diego prueba la caja en su celular antes de la siguiente tanda. El humo solo comprueba rutas: no sustituye lo anterior.
- **Textos que no cambian de significado:** «una captura de pantalla no cuenta como pago», «no pidas otro pago», estados pagado/pendiente/vencido, titular real, monto efectivamente cobrado, y los rótulos de simulación y «total ilustrativo». Una prueba falla si desaparecen.
- **Cada hallazgo de la auditoría** queda corregido con evidencia o aplazado con motivo, riesgo residual y aceptación de Diego. Ningún P0/P1 abierto cuenta como terminado. Casos de H5 que deben quedar resueltos: (1) un concepto largo en «En espera» no se corta sin remedio (importe y concepto legibles a 390 px); (2) tras recuperar un cobro de creación incierta, su aviso «sí se creó; no pidas otro pago» se ve junto al cobro abierto, sin tener que desplazarse.
- **Reversa por tanda:** el plan fija la versión funcional recuperable (hoy `1c17887`), los disparadores de reversa, la comprobación posterior y que los cobros ya emitidos se conservan. Antes de la entrega del 15-dic 23:59, Diego decide cuándo se congela el código; demo, video e instrucciones deben corresponder a la versión elegida.

## Modelo de amenaza
- Uso interno de un solo titular, pero con demo pública y visitantes anónimos: el pagador abre una ruta pública y `concept`/`metadata` son contenido no confiable (se renderiza como texto, nunca como HTML ni instrucción). La caja usa un token de sesión en el navegador.
- P1 = cualquier cambio que: altere qué se muestra como pagado, pendiente o vencido o permita cobrar dos veces; oculte «no pidas otro pago»; rompa el acceso a la caja o su autorización; renderice contenido no confiable como HTML; exponga credenciales o datos sensibles (incluidas capturas de auditoría); o deje producción sin el flujo de cobro funcionando. Un defecto que impida cobrar o esconda un aviso crítico es P1 aunque ocurra en una pantalla poco usual.
- Este intent no rebaja ninguna invariante de `REVIEW.md`. Lo estrictamente estético y de preferencia es P2.

## Fuera de alcance
- Reglas de pago del servidor (webhook firmado, polling, idempotencia, un cobro vivo por orden), contrato de la API y infraestructura de Cognito (G02–G06, A25).
- Presentar el sistema como oficial de pey/Banxico o como plataforma multi-comercio.
- Tema de WooCommerce y plugin de WordPress.
