# Síntesis · cobro por voz con catálogo propio

## Índice
- Manda: `intent.md` (hash actual bef26d982ede338e29385bef4984daf02ca8cef4).
- Antecedentes: `review-codex.md` (0/2/5) y `review-claude.md` (0/4/5), ambos sobre el hash 3817af4. `usage.md`: consumo.
- Tras la fase 1 se añadieron a «terminado» dos criterios (precio fijado al cobrar; una venta cuenta una vez). No se repite la fase 1; la fase 2 comprueba el cierre.

## Coincidencias
- 1–3 son el núcleo; 4–6 no deben condicionar el diseño.
- El precio puede cambiar entre el total mostrado y el cobro.
- La foto necesita cota de gasto propia; el teléfono del push no se guarda.

## Decisiones de Diego (2026-12-08)
- QR CoDi vivo y el cliente paga en efectivo: **permitir** (A). El registro va sobre la misma venta; un pago posterior del QR sale como pago extra a devolver a mano.
- Push (punto 4), sobre decidirlo el 11-dic: «No definamos una fecha, avancemos conforme le tiempo nos de para avanzar en la implementación y desarrollo». Va al final; si no está al congelar, queda fuera (`intent.md`).
- Revisor de la fase 2: **Codex**.

## Hueco → paso del plan → verificación
| Hueco | Paso | Verificación |
|---|---|---|
| Precio cambiado | La caja manda la versión del catálogo con la que mostró el total; 409 si cambió, salvo reintento de una venta ya creada | Prueba: editar catálogo con cuenta abierta |
| Venta duplicada | Id de venta estable para todos los métodos (hoy la llave incluye el método, `cashier.html:258-261`); registro manual idempotente y atado a la venta | Prueba: reintento, cambio de método, pago tardío |
| Monto no coincide | Mostrar la clasificación `invalid` en la caja | Prueba con pey simulado |
| Corte del día | Día CDMX; fecha de pago (CoDi) o de registro (manual); separa dinero confirmado de total de lista y excepciones | Prueba con cruce de medianoche y pago tardío |
| Catálogo editable | Catálogo actual como semilla (conserva sus patrones y `test_catalog.py`); patrones nuevos con `re.escape`; escritura condicional por versión; quitar «cafetería» del prompt | Suite |
| Foto | Reducir en el celular; límite de cuerpo solo en esa ruta; no guardar ni registrar la foto; nada se guarda sin confirmar; tope por llamada y diario | Prueba de límites + 3 fotos de Diego (impresa, a mano, ilegible) |
| Calendario | H1 = recorte vertical en el celular de Diego (catálogo en DynamoDB, cobro QR sin regresión) antes de la foto | Prueba manual de Diego |

## Sin verificar
- Precio y modelo de visión en OpenRouter (resuelto en `candidate-plan.md` §5) y si `provider.max_price` acota imágenes.
- Dictado y cámara en el celular de Diego; contratos de push y link.
- Si la revisión `@codex review` del PR consume la misma cuota semanal.
