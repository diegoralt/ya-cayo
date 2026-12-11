# Revisión fase 2 · cobro por voz

Implementó: Claude · Revisó: Codex
Modelo: GPT-6 (Codex) · Esfuerzo: high
Fecha: 2026-12-08
Hash revisado: 7a950f71a262bb1c87c8faf389daa7fc48ece39b
esfuerzo: high · P0/P1/P2: 0/1/2

El hash calculado de `candidate-plan.md` coincide con la entrada. También se comprobaron `intent.md` (`bef26d982ede338e29385bef4984daf02ca8cef4`) y `synthesis.md` (`a0ad810dc6fcc51562080efed456865684cc693a`). Rutas y líneas relativas a la raíz del repo.

Reglas leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` y el contrato `docs/agentes.md`, incluidas sus fuentes `docs/arranque.md` y `docs/contexto.md`; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Entradas revisadas: candidato, intent y síntesis.

## Veredicto

Requiere corregir la vuelta atrás antes de aprobar el plan; quedan además dos ajustes funcionales P2.

## Bloqueantes

- P1 · La vuelta atrás propuesta pierde la protección del registro manual. Escenario: se genera un QR, se registra efectivo sobre esa orden y se despliega `main` siguiendo `candidate-plan.md:86`; llega después un pago correcto dentro de la vigencia del QR. El código anterior ignora `manual_method`: `backend/core.py:300` clasifica por monto, vencimiento y estado, devuelve `valid` para esa orden pendiente y `backend/core.py:289` la pasa a pagada. Se habilita así la entrega de una venta ya cubierta manualmente, en lugar de advertir el pago extra exigido por `intent.md:52` y `synthesis.md:14`. Comprobación local: ejecuté la función actual con `status=pending`, `manual_method=cash` y pago vigente de un centavo; devolvió `valid`. **Arreglo:** definir una versión de retorno que conserve el bloqueo y la clasificación de pagos extra, o limitar la reversa a componentes compatibles manteniendo ese backend. Añadir una prueba de retorno con una venta manual y un pago posterior; advertir que vuelve a verse pendiente no resuelve la incompatibilidad.

## Debería

- P2 · Comparar únicamente el total no detecta todos los cambios de precio. `candidate-plan.md:23` y `synthesis.md:21` solo rechazan cuando cambia la suma. Con una cuenta de dos productos de $30 y $15, editar sus precios a $25 y $20 conserva los $45 y permite cobrar sin revisar de nuevo, aunque `intent.md:51` exige rechazar si cambió un precio. **Arreglo:** enviar y comprobar la versión del catálogo que respaldó la cuenta, o una instantánea de sus productos y precios; conservar primero la recuperación de ventas ya creadas. Añadir el caso de cambios compensados a la prueba de `candidate-plan.md:74`.

- P2 · Los patrones derivados necesitan resolver nombres solapados. `candidate-plan.md:10` admite nombres distintos y `candidate-plan.md:13` conserva los patrones de la semilla y deriva los nuevos con `re.escape`. El algoritmo actual recoge todas las coincidencias (`backend/catalog.py:76`) y acumula cada una (`backend/catalog.py:90`). En una comprobación local, conservando «Café» y agregando «Café frío» con el patrón propuesto, «un café frío» produjo una unidad de cada producto, `incomplete=False` y ninguna duda. Es un caso normal de menú que rompe la cuenta por voz de `intent.md:45`. **Arreglo:** seleccionar coincidencias sin solapamiento, priorizando el nombre completo, o marcar la ambigüedad para revisión. Incluir esa prueba junto a la de símbolos de `candidate-plan.md:73`.

## NO VERIFICADO

- Es una revisión de diseño: todavía no se ha comprobado la implementación de estos cambios. No ejecuté la suite completa `node --test && sh scripts/py-test.sh`; las comprobaciones descritas fueron locales y acotadas, sin BD ni servicios externos.
- No comprobé el contrato, precio ni cota real de tokens de visión de OpenRouter (`candidate-plan.md:51`, `candidate-plan.md:98`). La reserva de 3000 µUSD deberá justificarse antes de considerarla un límite efectivo por llamada.
- Pendientes las pruebas en el celular, cámara, dictado, ruido y fotos ilegibles, así como los costos reales de H4 (`candidate-plan.md:90`). El dictado del teclado y los despliegues desde rama siguen siendo decisiones explícitamente pendientes en `candidate-plan.md:17` y `candidate-plan.md:84`.
- No se leyó contenido de `.env*`, no se accedió a producción y solo se escribió este informe dentro del repo.
