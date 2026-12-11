# Revisión del intent (informe del implementador)

- Implementó: claude · Revisó: claude (autoinforme, sin leer el de Codex) · Sonnet 5.5
- Fecha: 2026-12-08
- Hash revisado: 3817af4b67e9d94ba12108956539925d598a6da2
- esfuerzo: medium · P0/P1/P2: 0/4/5

## Veredicto
Viable para 1–3; 4–6 son poco probables antes del 12-dic y no deben condicionar el diseño.

## Bloqueantes
- P1: el precio cambia entre que se lee el total y se pulsa cobrar (catálogo editable): `build_ticket` recalcula y cobra otro monto. → La caja envía el total que mostró; el servidor responde 409 si no coincide.
- P1: la venta manual no tiene idempotencia (`backend/core.py:455`), y el corte del día la sumaría doble aunque el punto 6 no entre. → Reusar la llave `attempt` en el registro manual, dentro del punto 3.
- P1: leer fotos con IA no tiene cota de gasto definida (`backend/agent.py:46` solo cuenta texto). → Tope de tamaño de imagen, precio máximo por llamada y presupuesto diario antes de llamar.
- P1: el push CoDi necesita el teléfono del pagador. → No persistirlo ni registrarlo: solo se envía a pey.

## Debería
- P2: la cita pide «paga una vez ya tenga entregado el producto», pero hoy la caja muestra «Entregar · sin pago confirmado». No bloquea el cobro, pero el texto contradice el flujo: ajustar o decidir.
- P2: quien recibe el PIN de la entrega (jurado) podrá cambiar el catálogo. Prever cómo restaurarlo.
- P2: la edición del catálogo por voz es lo primero que se recorta si falta tiempo; tocar la pantalla ya la cubre.
- P2: el corte del día necesita definir el día en hora de CDMX.
- P2: README, textos de entrega y video describen el catálogo fijo: hay que actualizarlos dentro de las fechas.

## NO VERIFICADO
- Contrato del push CoDi y del link de pago contra pey real.
- Dictado y cámara en el celular de Diego.
- Qué modelo de visión de OpenRouter lee bien un menú escrito a mano y a qué precio.
