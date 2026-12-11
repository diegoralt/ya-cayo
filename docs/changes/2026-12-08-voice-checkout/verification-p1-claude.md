# Verificación P1 · §7.1 · ronda 3
Implementó: Codex · Revisó: Claude
Modelo: claude-opus-5-5 · Esfuerzo: high
Fecha: 2026-12-09
Hash revisado: d7bd9970fbe36b11324bc8a7d7683a9e5fbdd79c
esfuerzo: high · P0/P1/P2: 0/0/3

## Veredicto
- **P1-5 queda cerrado.** §7.1.1 ahora incluye todo lo que pidió la ronda 2:
  - Una propuesta con dudas no suma nada y deja un estado `pending`.
  - `pending` desactiva «Cobrar», efectivo y transferencia.
  - Sus líneas se muestran solo como texto («No agregué nada: …»), nunca en la lista de la cuenta ni junto a «Confirmar ticket».
  - Se borra con la siguiente propuesta, al tocar un producto, con «Vaciar» o con «Descartar».
  - La voz pasa al método solo si no hay `blocked` ni `pending`.
  - `blocked` sigue igual: lo activan las ediciones y los cambios de catálogo, y una propuesta limpia no lo quita.
- **Los dos casos de la ronda 2 ya no cobran de menos:**
  - **Lectura A:** con pan ×1, «dos cafés y un pastel» desactiva el cobro. El cajero no puede cobrar $15 creyendo que los cafés están en la cuenta.
  - **Lectura B:** los «2 cafés» ya no aparecen junto a «Confirmar ticket». Y si el cajero toca «Confirmar ticket», solo se quita `blocked`: `pending` sigue y el cobro sigue desactivado.
- **Al repetir el pedido se suma sobre la cuenta anterior.** Con pan ×1, «dos cafés y un pastel» y luego «dos cafés» dan pan ×1 y café ×2. La propuesta limpia borra `pending`.
- **La prueba está fijada** en §7.1.6 (`voice.test.js`). Revisa tres cosas: `qty` no cambia, los botones de cobro quedan desactivados y aparece «No agregué nada». Luego, con «dos cafés», el resultado es pan ×1 y café ×2.
- **No hay contradicciones nuevas de dinero.** Además, los cambios de §7.1.2 y §7.1.3 resuelven los dos P2 de la ronda 2: la bandera se aplica por palabra completa sobre el texto sin acentos, y la respuesta ahora es «No entendí: di el método o "quita …"».

## P1
Ninguno.

**P2 (no cuestan dinero en el uso normal)**
- **«Descartar» todavía no existe.** En `public/cashier.html` solo están «Vaciar» (`:428`) y «Confirmar ticket» (`:416`). Si el cliente al final solo quiere el pan, el cajero necesita quitar `pending` sin cambiar la cuenta, y eso solo lo hace «Descartar». Conviene que el plan diga que es un botón nuevo, junto al texto de `pending`, y que solo borra `pending`. Si se implementa como un «Vaciar», la cuenta queda vacía a la vista: no se cobra mal, pero se pierde trabajo.
- **`pending` no está en dos lugares donde ya está `blocked`:**
  - **Al guardar y recargar** (`:292` y `:543`): si no se guarda, al recargar la página se pierde `pending` y el cobro se vuelve a activar. La cuenta en pantalla sigue siendo correcta (pan ×1), así que no se cobra mal.
  - **En la confirmación hablada** (`:527`, `|| blocked`): solo importaría si alguien escribe una propuesta con dudas en el cuadro de texto dentro de la ventana de 15 s de esa confirmación. No es uso normal.

  Basta con una línea: «`pending` se guarda y comprueba donde hoy se guarda y comprueba `blocked`».
- **Una resta con dudas no comparte el formato de `pending`.** §7.1.2 dice «no cambia nada y lo dice», pero no deja `pending` ni define el texto. La pantalla no se contradice: la lista sigue mostrando lo que no se quitó. Aun así, por simetría conviene usar el mismo texto: «No quité nada: … · no reconocí: …». Este punto ya estaba así en la ronda 2; no lo abre este cambio.

## NO VERIFICADO
- **Hash:** `git hash-object` del archivo `docs/changes/2026-12-08-voice-checkout/plan.md` da `d7bd997…`, igual al pedido, y coincide con lo que tiene `HEAD` (commit `50ba387`). Revisé `git diff aa06941 HEAD`: el cambio solo toca §7.1.1, §7.1.2, §7.1.3, el precio de §7.1.4 y §7.1.6.
- **Ruta local:** el directorio de revisión solo contiene `.claude`. Revisé el repo en `~/Desktop/projects-ai/ya-cayo`.
- **Pruebas:** no corrí `node --test` ni `sh scripts/py-test.sh`. El cambio solo toca el plan, y las pruebas nuevas de §7.1.6 no existen todavía.
- **IA:** no llamé a `mistral-nemo`. El cierre no depende de ella: si una propuesta trae dudas, con IA o por reglas, no suma nada y bloquea el cobro.
- **Dictado en el celular de Diego:** sigue pendiente, igual que en las rondas 1 y 2.
