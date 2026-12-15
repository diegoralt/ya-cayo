# Ya Cayó para WooCommerce

Plugin mínimo de pasarela (un archivo) que cobra pedidos de WooCommerce con CoDi a través del backend de Ya Cayó en AWS. Construido durante el hackatón; usa WooCommerce (tercero, GPL).

## Cómo funciona
1. Al pagar, el **servidor** de la tienda pide el cobro a `POST /api/store` con firma HMAC (Standard Webhooks) y el secreto de la tienda. El navegador nunca crea ni confirma cobros.
2. El backend guarda la vinculación tienda + pedido + clave del pedido (`order_key` de WooCommerce, aleatoria: si se reinstala la tienda y los números se repiten, un pedido nuevo nunca hereda el pago de otro) + intento + importe + moneda y cobra **exactamente** el total del pedido (MXN, hasta $50 en esta instancia).
3. La persona paga desde la página del QR. La página de gracias consulta el estado (firmado) y se recarga cada 10 s; un WP-Cron horario cubre a quien cierra la pestaña.
4. El pedido se marca pagado solo si la respuesta coincide en tienda, pedido, total en centavos y moneda y trae el id de transacción confirmado por pey. Un cobro de prueba de $0.01 nunca marca pagado un pedido real.

## Instalación
- Copia `ya-cayo-woocommerce/` a `wp-content/plugins/` y actívalo (requiere WooCommerce y moneda MXN).
- WooCommerce → Ajustes → Pagos → «Ya Cayó (CoDi)»: URL del backend (HTTPS) y secreto de la tienda (el mismo valor que `/yacayo/store-secret` en SSM).
- Usa el checkout clásico (página con `[woocommerce_checkout]`); el checkout de bloques no muestra esta pasarela.

## Sincronizar productos
En los ajustes de la pasarela, «Sincronizar productos» pide el catálogo a la caja (operación firmada `catalog`) y crea o actualiza productos simples de WooCommerce (nombre y precio), vinculados por `_yacayo_id`. Un solo sentido: la caja manda; no borra productos ni toca stock, categorías o imágenes. Se descartan ids, nombres con etiquetas o precios fuera de $0.01–$1,000.00. La caja muestra los cobros de la tienda aparte, en «Tienda en línea» (solo lectura, fuera del total del día).

## Aspecto
Con la pasarela activa, el checkout clásico y «pedido recibido» usan los colores de la app (`assets/checkout.css`, solo en esas páginas). El tema de la tienda no cambia; algunos avisos siguen con su estilo.

## Límites
- Un pedido de más de $50 no se puede cobrar (tope del backend); hoy la tienda muestra un error genérico.
- Una tienda por despliegue (cada comercio con su propia cuenta y API key de pey).
- Quien llegue al checkout puede ocupar los 3 cobros vivos de la instalación (un QR por pedido, 6 min): el mostrador se queda sin QR hasta que venzan. Es el límite de «un cobro vivo por orden» y de la capacidad, no un error.
- La URL del backend debe ser `https://`: con otra el plugin no envía nada ni da por pagado ningún pedido.
- El QR se abre en otra pestaña: la confirmación («Pago confirmado») aparece sola en la pestaña de la tienda, que se recarga cada 10 s.
- Sin reembolsos automáticos: una devolución es un registro manual.
- Un pago tardío a un QR ya vencido (o reemplazado) aparece en la caja, no en el pedido de WooCommerce: revisión y devolución manual.
- Sin probar aún en un WordPress real: que el WP-Cron recupere un pedido que WooCommerce canceló por falta de pago (stock retenido) y se pagó antes.
- Pruebas: `sh scripts/py-test.sh` corre `php -l` y `wordpress/tests/plugin-test.php` en PHP 8.3.14 (Docker).
