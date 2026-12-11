# Experiencia moderna y por voz primero en la caja

- **Pidió:** Diego · 2026-12-11 · chat con Claude Code
- **Por qué es mediano:** producción (la caja, el pagador y el flujo de cobro por voz que mueve dinero) y lleva más de medio día; levanta el congelamiento de la caja del 10-dic.

## Lo que se pidió
> la experience actual de la página se siente muy lineal, sin chiste. Debemos mejorar la experiencia de usuario para que se sienta un sistema mas moderno, confiable, fluido y que tenga buena usabilidad. Si es necesario ajustar el color, imagenes, textos u otros componentes, veamos que mejoras podemos realizar. Este análisis debe ser exhaustivo con toda la parte visual, textos, navegación, entre otros puntos importantes que tengan que ver con UX, UI y desarrollo web en mobile. Toma el rol que te permita ser mas objetivo en este analisis, revisa que tenemos en los agentes de aitmp para tomar de referencia y apóyate de Codex en la revisión. Debemos empujar mas el uso del sistema por voz, la idea es que la solución sea como decirle a una persona que necesita cobrar y avanzar con el cobro con la menor fricción posible. La parte de los productos tambien debe buscar agregar, modificar o eliminar por voz.

## Qué cuenta como terminado
- Un cajero con el celular en una mano arma y cobra una venta hablando, sin tocar la pantalla salvo para mostrar el QR, y ve en pantalla lo que se entendió mientras habla.
- Agregar, cambiar el precio y quitar un producto se hace por voz desde la misma pantalla de cobro, con confirmación clara y deshacer.
- La caja y la página del pagador se ven y se sienten como un producto actual: jerarquía clara, el total y el estado dominan, movimiento con propósito, sin textos de ingeniería.
- «Pagado» sigue saliendo solo del servidor; el cobro por voz sigue exigiendo una confirmación hablada explícita tras oír el total.
- `node --test && sh scripts/py-test.sh` en verde y capturas reales (celular de 390 px) antes y después.

## Modelo de amenaza
- Sin adversario nuevo: es presentación y flujo de voz. P1 = un cobro que se crea sin confirmación explícita del cajero, un «pagado» que no viene del servidor, o la caja inutilizable (no se puede cobrar). Lo demás es P2.

## Fuera de alcance
- Cambios en el backend de pagos, el webhook, la integración con pey, la infraestructura o el plugin de WooCommerce.
- Cobro con tarjeta, push, plataforma multi-comercio.
