# Inventario de pantallas y estados (línea base `1c17887`)

Fuente: `public/cashier.html` y `public/pay.html`. Cada fila es una captura «antes» a 360/390/430 px (H0b) y una fila de la auditoría (H1). `public/mockup.html` no se sirve en producción y queda fuera.

## Pagador · `/pay/:token` (`pay.html`)
| Estado | Cuándo aparece |
|---|---|
| Cargando | Primera consulta en curso |
| Esperando (`waiting`) | Cobro vivo: QR, cuenta regresiva, barra, ayuda y «¿Aún no tienes CoDi?» |
| Esperando con QR roto | La imagen falla: aviso, «Volver a cargar el QR» (mismo cobro) |
| Verificando (`closing` / `uncertain`) | Reloj en cero o consulta fallida con el cobro vivo |
| Pagaste (`paid` / `delivered`) | Confirmado por el servidor: sello «Ya cayó» |
| Pagaste con posible duplicado (`duplicate`) | Confirmado más una incidencia |
| Pago fuera de tiempo (`late`) | Pago tardío sin otra incidencia |
| Pago por revisar (`invalid`) | Importe distinto, duplicado o pago extra sin confirmar |
| Cobro en caja (`counter`, `counterExtra`) | Se pagó en mostrador; con o sin incidencia |
| Cobro vencido (`expired`) | Pasó el plazo sin pago |
| Enlace inválido (`notFound`) | Token desconocido (404) |
| Consulta degradada | `slow` (>8 s), `timeout`, `service` (5xx/429), `offline`; aviso aparte del estado del pago |

## Acceso (`cashier.html`)
| Estado | Cuándo aparece |
|---|---|
| Arranque («boot») | Antes de saber si hay sesión |
| Pantalla de acceso | Sin sesión; botón de entrar y «otra cuenta» |
| Abriendo / Terminando de entrar | Redirección a Cognito y regreso con código (PKCE) |
| Errores de acceso mapeados | Configuración, red, plazo, código inválido, estado distinto |
| Sesión vencida | Aviso al volver a la pantalla de acceso, con la cuenta descartada |
| Salir | Cierre de sesión y notificación si falla |

## Caja · pestaña Cobrar
| Estado | Cuándo aparece |
|---|---|
| Nueva venta vacía | Voz/texto, catálogo, cuenta |
| Cuenta armada | Líneas, restas, total, propuesta del agente («por reglas, sin IA» o IA), dudas |
| Creando cobro / Registrando venta | POST en curso (botones bloqueados) |
| Cobro abierto: esperando | QR, importe, total ilustrativo, cuenta regresiva |
| Cobro abierto: pagado | Confirmación del servidor, entrega |
| Cobro abierto: vencido / QR roto / incidencia | Duplicado, tardío, importe distinto, «Revisar pago» |
| Efectivo / transferencia | Registro «no verificado» |
| Otro monto | Cobro manual |
| Error de creación | Mensajes fijos (catálogo cambió, ya tiene cobro, no confirmada) |
| Creación incierta recuperada | «Sí se creó», cuenta cerrada, cobro abierto |
| «En espera» | Lista de cobros vivos con folio, concepto, vence en |
| Bandeja «Pagos e incidencias» | Cobros pagados o con incidencia en cualquier pestaña |
| Banner de red | Sin conexión, ocupado, servicio, tardando (>8 s) |

## Caja · pestaña Reportes
| Estado | Cuándo aparece |
|---|---|
| Reporte del día | Confirmado hoy, efectivo/transferencia sin verificar, más vendidos, incidencias, hora de actualización |
| Reporte vacío | Sin ventas ni incidencias |
| Reporte con error | Mensaje de la consulta fallida |
| Cobros recientes | Lista, vacío («Aún no hay cobros») |

## Caja · pestaña Productos
| Estado | Cuándo aparece |
|---|---|
| Catálogo | Lista editable, vacío |
| Edición | Borrador, deshacer, guardar con venta abierta bloqueado, versión cambiada |
| Dictado de cambios | Voz con lectura previa y frase exacta |
| Foto del menú | Propuesta que solo llena el borrador |

## Transversales
Barra inferior (Hablar / Cobrar, pestañas), cabecera (marca, Salir, sonido), rótulos de simulación y «total ilustrativo», avisos de red.
