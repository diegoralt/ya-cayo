# Revisión fase 1 · intent (implementador)

Implementó: Claude · Revisó: Claude (informe propio, sin leer el de Codex) · Sonnet 5.5 / medium
Hash revisado: 57498314e007069b66b4c1caaa28a84e790a59b7
esfuerzo: medium · P0/P1/P2: 0/2/2

## Veredicto
Claro y verificable; faltan dos definiciones que cambian el diseño: qué es «pagos por revisar» frente a «pagos» y de dónde salen las filas paginadas.

## Bloqueantes
- P1 · La pestaña de pagos no existe: hoy hay tres (Cobrar, Reportes, Productos). «A» (contador en la pestaña) debe decidir si es una cuarta pestaña «Pagos» o el contador sobre «Reportes»; sin eso no se puede verificar «a un toque desde cualquier pestaña». (`public/cashier.html:294-298`)
- P1 · «Mostrar más» sobre `orders`: la lista llega completa del servidor y se pinta entera (`paintList`, `:743-761`); la paginación es solo de vista. El plan debe fijar que la fila seleccionada y toda fila por revisar quedan siempre visibles aunque pase de la página (si no, un pago por revisar puede quedar oculto: P1 del modelo de amenaza).

## Debería
- P2 · Dar el nombre del contador y su `aria-label` (qué anuncia el lector de pantalla cuando cambia).
- P2 · Aclarar si la lista de productos paginada es la del editor (`#filasCatalogo`) o el menú de venta (`#menu`); ambos crecen sin tope.

## NO VERIFICADO
- Cuántas filas devuelve hoy `/orders` y si el servidor ya limita (no se tocó `backend/`).
