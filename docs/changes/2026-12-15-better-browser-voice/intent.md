# La caja usa la voz más natural instalada en el equipo

- **Pidió:** Diego · 2026-12-15 · chat
- **Por qué es mediano:** despliegue a producción

## Lo que se pidió
> «Hay forma de mejorar la voz utilizada en el sistema con la que se interactua en el navegador?»
> «Vallamos con la opción 2» (opción 2: «la caja busca las voces del equipo y prefiere las más naturales»)

## Qué cuenta como terminado
- En un equipo con varias voces en español, la caja lee con la preferida (es-MX antes que otras; las naturales antes que la básica).
- En un equipo sin lista de voces o sin voz en español, lee como hoy.
- Si la voz falla, el flujo de cobro sigue deteniéndose sin cobrar.

## Modelo de amenaza
- Sin adversario. P1 = que un aviso o el total dejen de oírse y aun así se pueda confirmar por voz.

## Fuera de alcance
- Voz en la nube (Polly) o la voz de la mascota.
