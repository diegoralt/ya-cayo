# Síntesis

Manda `candidate-plan.md`/`plan.md`; los `review-*.md` son antecedentes. Sin desacuerdos con lo pedido.

| Hueco | Plan | Verificación |
|---|---|---|
| Orden de preferencia sin definir | es-MX > es-US > es-419 > otro es; dentro del idioma: nombre «natural» y luego local; empate: orden del equipo | prueba de selección |
| Voces que llegan tarde | `getVoices()` en cada lectura, sin esperar | prueba con lista vacía |
| Aviso y diálogo por rutas separadas | un solo `utter()` para `speak` y `say` | prueba |
| Voz elegida que falla | se descarta y la siguiente lectura usa la de siempre; `sayOrStop` sigue deteniendo | prueba de fallo tras lecturas correctas |
| Audio real por plataforma | escucha manual de Diego | NO VERIFICADO hasta entonces |
