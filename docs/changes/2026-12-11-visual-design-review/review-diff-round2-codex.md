Implementó: claude · Revisó: codex · gpt-6/high
Fecha: 2026-12-12
Hash revisado: cd749fbf54054388a73c7680010282bc4fae30e4
Base: 982fab348ed4632705b64e6597d9bd7e96993d78
Destino: main
esfuerzo: high · P0/P1/P2: 0/0/2

Entrada comprobada: HEAD coincide con el SHA indicado y la base es el ancestro común. Revisado `git diff 982fab348ed4632705b64e6597d9bd7e96993d78...HEAD`, con alcance H1a. Hashes de las fuentes: `intent.md` = `5f690c6b5fec5dd89888e96534f624187c456386`; `plan.md` = `747e5b6b1c145a72a87b71780f411fd163808cda`. Modelo de amenaza aplicado: uso interno y escenarios financieros descritos en `docs/changes/2026-12-11-visual-design-review/intent.md:25`.

Fuentes leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, contrato `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, intent, plan, síntesis y aceptación de H1a; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Las conclusiones se contrastaron con el código y las pruebas.

Verificación en un scratch con archivos del HEAD: `node --test`, **57/57**; `sh scripts/py-test.sh`, **151/151 backend y 19/19 infraestructura**, plugin PHP y `cdk synth` correctos. CDK necesitó redirigir su caché al scratch por los permisos del sandbox. Reproducciones adicionales con el script real del pagador: error de imagen → polling → recuperación del mismo token mediante GET; vencimiento local; confirmación con varias incidencias; ocultación de tarjeta y ayuda tras 404. Sin acceso a producción.

## Veredicto

Sin bloqueantes P0/P1 en H1a; dos hallazgos P2 y barrido obligatorio de secretos pendiente.

## Bloqueantes

Ninguno confirmado dentro del modelo de amenaza. La confirmación conserva prioridad ante incidencias; una incidencia sola oculta el QR y no completa el pedido. La renovación con un pago tardío conocido devuelve 409.

## Debería

- P2 · El identificador nuevo `estado` sigue incumpliendo la regla de nombres técnicos en inglés. Se introduce en `test/pay.test.js:154` y se usa en las aserciones siguientes. Es una variable de código, no texto visible; aplica `REVIEW.md:11`. **Arreglo:** renombrarla a `statusText` y actualizar sus usos.

- P2 · Falta una prueba de la recuperación que ofrece «Volver a cargar el QR». La prueba de `test/pay.test.js:163` invoca `onerror` y comprueba la visibilidad del aviso/botón, pero nunca ejecuta el clic de `public/pay.html:139`. Comprobación por mutación, solo en scratch: eliminando ese manejador, las **12/12 pruebas del pagador siguen pasando**. La acción podría quedar inerte sin que la suite detectara que C04 dejó de funcionar. **Arreglo:** añadir la secuencia imagen fallida → polling → clic → imagen recuperada, comprobando que las solicitudes siguen siendo GET al mismo token y que el polling previo no borra el aviso. Lo exigen `REVIEW.md:8` y el comportamiento C04 de `docs/changes/2026-12-11-visual-design-review/plan.md:17`. La reproducción independiente funciona actualmente; el hallazgo es de cobertura.

## NO VERIFICADO

- Barrido obligatorio `sh scripts/secrets-sweep.sh` sobre el repo real y su historial. Lee `.env` en `scripts/secrets-sweep.sh:28` y `scripts/secrets-sweep.sh:30`, acceso prohibido en esta sesión. Los tests del barrido usan datos ficticios y no sustituyen el requisito previo al push de `docs/agentes.md:25`.
- Render en navegador a 390 px, decodificación/escaneo de un QR real, pagos reales y WooCommerce con su tema. Las comprobaciones del pagador usan DOM simulado; las del plugin usan dobles de WordPress. Límites declarados en `docs/changes/2026-12-11-visual-design-review/acceptance-h1a.md:23`.
- Ejecución efectiva de Qwen durante la implementación y procedencia de sus propuestas: el diff documenta el procedimiento, pero no permite auditar esas ejecuciones (`docs/changes/2026-12-11-visual-design-review/plan.md:35`). H1b–H5 continúan fuera del alcance de este cierre de H1a.
