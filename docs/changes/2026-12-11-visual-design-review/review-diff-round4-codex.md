Implementó: claude · Revisó: codex · gpt-6/high
Fecha: 2026-12-12
Hash revisado: 80b2bc0e13c1cf5b23f5475fd8e9fd5c013380f2
Base: 982fab348ed4632705b64e6597d9bd7e96993d78
Destino: main
esfuerzo: high · P0/P1/P2: 0/1/0

## Veredicto

No aprobar todavía: el pagador sigue invitando a pagar cuando falla la consulta a pey.

## Bloqueantes

- P1 — Propagar al pagador el fallo de reconciliación, también cuando su petición HTTP sí llega al backend. La advertencia nueva de `public/pay.html:124` depende de `failed`, pero `public/pay.html:144` lo pone en `false` ante cualquier respuesta HTTP correcta. La ruta pública sigue devolviendo 200 con el estado anterior incluso si pey falla (`backend/router.py:199`, `backend/router.py:202`); la protección por `PENDREC` añadida en `backend/store.py:121` solo protege a la tienda. **Escenario:** un cobro sigue vigente, el cliente paga y la siguiente consulta a pey falla antes de registrar la transacción localmente → `/api/payment/:token` responde `pending`, sin incidencias, y la pantalla muestra «Esperando tu pago / Escanea el QR con tu banco desde otro celular», con QR y ayuda visibles, sin «no vuelvas a pagar» (`public/pay.html:79`, `public/pay.html:126`, `public/pay.html:133`). Invita a repetir un pago cuya confirmación no se pudo consultar, supuesto P1 explícito de `docs/changes/2026-12-11-visual-design-review/intent.md:25`.

  **Comprobación:** reproducción en scratch con DynamoDB Local, `FakePey` con una transacción pagada y `query_fails=True`, handler público real y su JSON pasado al script real del pagador mediante el mismo tipo de DOM simulado de la suite. Resultado: HTTP 200, `status=pending`, las cuatro banderas en `false`, `PENDREC` presente, QR/ayuda visibles y advertencia de no repetir ausente. No se usó producción ni un pago real.

  **Arreglo:** extender a la ruta pública el tratamiento de reconciliación pendiente/fallida cuando no hay pago ni incidencia confirmados; por ejemplo, devolver 503 mientras persista `PENDREC`, conservando la prioridad de los hechos ya registrados y el lease compartido. Así el pagador puede mostrar la incertidumbre y la advertencia existente, sin añadir transacciones ni identificadores al contrato público. Añadir una regresión backend→DOM con fallo de pey → fallo dentro del lease → recuperación al mismo pago. `test/pay.test.js:225` solo simula un fallo de transporte navegador→backend; no detecta este caso. Corrección acotada a H1a, viable antes del 15-dic.

## Debería

Sin hallazgos P2.

## NO VERIFICADO

- Pago bancario real, QR escaneable, composición visual en navegador a 390 px, tema real de WooCommerce, accesibilidad con lector de pantalla y Cognito desplegado. Los dobles y el DOM simulado no acreditan esas comprobaciones.
- Barrido obligatorio `scripts/secrets-sweep.sh`: no ejecutado porque lee `.env`, cuya lectura está prohibida. El examen de patrones sensibles en las líneas añadidas no sustituye ese barrido.
- Procedencia de las propuestas de Qwen, aprobaciones históricas y evidencia de capturas: no comprobadas. No se leyeron los cuerpos de los informes anteriores de revisión; se mantuvo la revisión independiente.

Verificación ejecutada en una copia scratch: `node --test && sh scripts/py-test.sh`, con 61 pruebas JavaScript, 154 de backend y 19 de infraestructura correctas; plugin PHP y `cdk synth` correctos. Se cambió únicamente en scratch el nombre/puerto del contenedor de DynamoDB y la ubicación de las cachés para respetar el sandbox. `git diff --check` correcto. HEAD y base comprobados; la base indicada coincide con el ancestro común. La reproducción adicional anterior evidencia el caso que la suite no cubre.

Fuentes normativas leídas: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, el `intent.md` y `plan.md` del cambio, y las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Alcance evaluado: H1a; los hitos posteriores siguen pendientes según el plan.

Hashes de los documentos de entrada calculados con `git hash-object`: intent `5f690c6b5fec5dd89888e96534f624187c456386`; plan `0beaf128c80ae39f0ede398c195cef12fc7e38cc`. El encargo no proporcionó hashes separados para esos documentos; el SHA revisado sí coincide con HEAD.
