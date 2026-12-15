# Pedidos de la tienda visibles en la caja y catálogo compartido caja → WooCommerce

- **Pidió:** Diego · 2026-12-15 · chat
- **Por qué es mediano:** producción (nueva lectura y nueva operación firmada en `/api/store`, deploy) y toca la superficie de dinero/precios; bounty WordPress.

## Lo que se pidió
> «vamos con la opción 1 y 2» (1: pedidos de WooCommerce visibles en la caja; 2: catálogo compartido de un solo sentido, caja → tienda, con «Sincronizar productos»)

> «Avanza con las 2 completas asumiendo el riesgo, para trabajar bien y gastar contexto de más, las revisiones con modelos altos deben ser acotadas»

## Qué cuenta como terminado
- La caja muestra, en una sección aparte «Tienda en línea», los últimos cobros de WooCommerce con folio de pedido, monto y estado. Solo lectura: no entran al total del día, al corte ni a Reportes y no ofrecen «Entregar».
- La operación firmada `catalog` de `POST /api/store` devuelve `{version, items:[{id,name,priceCents}]}` del catálogo de la caja; sin firma válida o sin `store-secret` responde igual que hoy (401/404).
- «Sincronizar productos» en los ajustes de la pasarela crea o actualiza productos simples de WooCommerce (nombre y precio) vinculados por el `id` de la caja; nunca borra ni toca stock, categorías ni imágenes. Un solo sentido.
- `verification:` en verde (incluye la prueba nueva de backend, la de la caja y la del plugin en PHP).

## Modelo de amenaza
- Repo público, cliente anónimo que conoce el código: P1 = leer catálogo o pedidos sin firma/PIN; que el plugin o la caja marque algo pagado por esta vía; que la sincronización cambie precios en WooCommerce con datos sin validar (precio negativo, no entero, HTML en el nombre); romper el cobro de tienda o el listado del mostrador existentes.
- Todo lo demás (estilo, paginado de la sección nueva) es P2.

## Fuera de alcance
- Inventario, sentido tienda → caja, borrar productos, imágenes/categorías, checkout de bloques, pagos tardíos en el pedido, reembolsos.
- Contar pedidos de tienda en el corte o en Reportes (decisión previa: el mostrador es del mostrador).
- `cdk deploy`, merge y cualquier cambio de Cognito sin aprobación directa de Diego.
