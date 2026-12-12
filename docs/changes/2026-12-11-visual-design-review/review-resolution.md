# Resolución de la revisión de H1a

La revisión independiente de `d3c3a097ecafd0273db579abf9ed9fe5ab2dd141` no encontró bloqueantes y reportó dos P2 (`review-diff-codex.md`). Se aceptan ambos:

- **Continuidad:** se retiró de `.claude/STATE.md` la afirmación de publicación; se conservan los pendientes de entrega y las decisiones abiertas.
- **Nombres técnicos:** Qwen generó el renombre de los identificadores nuevos del pagador: `recargar` → `reloadQr`, `comoPagar` → `paymentHelp`, `TITULO` → `TITLES`. Se actualizaron HTML, JavaScript y pruebas; los textos visibles permanecen en español. Los identificadores anteriores a H1a no se renombraron.

La suite completa volvió a pasar después de este ajuste: 59 pruebas JavaScript, 151 del backend, 19 de infraestructura, plugin PHP y síntesis de CDK. El barrido de secretos continúa **NO VERIFICADO**: requiere resolver la autorización de la lectura interna de `.env` antes del push. La revisión local no lo sustituye, ni autoriza integrar o desplegar.

## Segunda ronda

Se aceptan los dos P2 de `review-diff-round2-codex.md`: la variable nueva `estado` de la prueba se renombra a `stateMessage`; se añade la recuperación automática completa al test persistente. La secuencia verifica error de imagen, persistencia del aviso durante el polling, clic real del botón, imagen visible otra vez y exactamente tres GET al mismo token. La comprobación por mutación en un scratch confirma que retirar el manejador hace fallar esa prueba. Además se prueba el 404: oculta tarjeta y ayuda y detiene el polling. Los identificadores DOM preexistentes no se renombraron.

## Tercera ronda · cierre pendiente de autorización

Se aceptan el P1 y el P2 de `review-diff-round3-codex.md`. Qwen propuso los cambios y las pruebas:

- **P1:** `backend/store.py` consulta la marca duradera `PENDREC` después de la reconciliación compartida. Devuelve 503 para un estado pendiente/desconocido sin hechos confirmados, por lo que el plugin usa su rama de reconsulta sin CTA. Mantiene 200 para pagos válidos e incidencias conocidas. No cambia el esquema ni evita el lease.
- **P2:** el mensaje del pagador tras perder la consulta conserva la advertencia de no repetir el pago. Se comprueban esperando y reloj terminado, con recuperación posterior.
- **Pruebas:** se transfieren respuestas reales del backend al render PHP; se conserva el mismo cobro y se aplica una sola vez. Se prueban hechos conocidos, fallo de otro lector y el límite de consultas. Verificación completa: 61 JavaScript, 154 backend, 19 infraestructura, PHP y CDK correctos; el presupuesto de capacidad sigue en verde sin ajustar techos.

La corrección local no modifica el veredicto histórico ni habilita el push. La confirmación independiente del nuevo HEAD requiere una cuarta ronda autorizada: `~/.claude/reference/ai-native-workflow.md`, sección «Revisión cruzada», fija «tope de 3 rondas por cambio». El barrido de secretos sigue pendiente de la autorización de lectura automática de `.env`.


## Cuarta ronda · ruta pública

Diego autorizó la cuarta ronda con el mismo modelo y esfuerzo, y el barrido automático de secretos sin abrir archivos ni mostrar valores. El barrido terminó sin hallazgos. El informe histórico `review-diff-round4-codex.md` conserva su veredicto y los límites de su ejecución: su nota del barrido describe lo que comprobó el revisor, no revoca la autorización posterior del usuario.

Se acepta el P1 de la ruta pública: la protección de la tienda no impedía que `/api/payment/:token` devolviera un pendiente aparente tras fallar pey. Qwen propuso el tratamiento equivalente en `backend/router.py`: después de la reconciliación compartida, consulta `PENDREC` si no hay pago ni incidencia confirmados y devuelve 503 mientras exista. Un pago registrado o una incidencia conocida mantienen su respuesta 200. Se conservan el token, el contrato de campos y el lease; no se crea otro cobro ni se agregan datos financieros al contrato público. El pagador oculta la ayuda cuando falla su primera consulta.

La regresión persistente transmite las cinco respuestas reales del handler al script real del pagador, ejecutado en un DOM simulado: pendiente → fallo de pey → fallo dentro del lease → recuperación → confirmación repetida. Comprueba advertencia de no repetir, importe conservado, confirmación recuperada, cinco GET al mismo token, un solo QR y tres consultas a pey. También comprueba un primer acceso con 503 y los hechos ya registrados durante fallos posteriores. Los helpers se adaptaron a las rutas, tuplas y elementos reales del proyecto; se descartaron propuestas Qwen que inventaban esas interfaces.

La mutación en scratch que retira solo el tratamiento público de `PENDREC` hace fallar la regresión en el primer 503 esperado. El informe de cuarta ronda no se edita para simular aprobación. La confirmación independiente del arreglo requiere otra autorización: se consumió la ronda adicional que Diego aprobó, y el flujo global limita a tres rondas por cambio.


**Capacidad del arreglo público:** la lectura consistente de `PENDREC` añade 1 RCU al pagador (4 RCU / 1 WCU por consulta caliente). El polling pasa de 4 a 5 segundos para conservar la tabla de 10 RCU / 10 WCU; no se reduce la consistencia ni se amplía infraestructura. La prueba usa el intervalo real del HTML en la proyección y conserva el límite global: con 50 órdenes, dos cajas y tres pagadores, 9.6 RCU/s y 9.5 WCU/s. El techo por llamada documenta el coste medido nuevo; no sustituye la comprobación agregada. La confirmación automática puede tardar hasta un segundo más entre consultas.

Verificación final de esta corrección: `sh ~/.claude/bin/verify` correcto, con 61 pruebas JavaScript, 156 de backend, 19 de infraestructura, PHP y síntesis CDK. El barrido autorizado se repetirá sobre el commit final antes de publicar.


## Quinta ronda · incertidumbre sin invitación a pagar

Diego autorizó otra ronda con GPT-6.1-Sol/high. El lanzador interactivo quedó detenido antes de enviar el encargo en un aviso de actualización del CLI. Se cerró esa terminal sin responder el menú y se ejecutó la revisión independiente con `codex exec`, el mismo modelo/esfuerzo y el perfil `rev` verificado. El wrapper interactivo no completó su flujo; el informe sí se produjo y su validador detectó P0/P1/P2 0/1/1. No habilita el push. Se conserva íntegro en `review-diff-round5-codex.md`.

Se aceptan ambos hallazgos y Qwen propone sus correcciones:

- **P1:** el pagador distingue `uncertain` cuando falla una lectura sin hechos conocidos. Conserva importe y token, pero oculta QR, ayuda e instrucciones para pagar y sustituye «Vas a pagar». Solo una nueva respuesta correcta puede restaurar la invitación. La matriz de hechos confirmados mantiene pago, incidencias y registro en caja durante fallos posteriores.
- **P2:** el filtro público de `PENDREC` preserva también `paidAtCounter`. El registro manual no produce un sello de pago CoDi ni permite volver a pagar; conserva QR nulo.

La prueba backend→DOM exige ahora que QR, ayuda y acordeón estén ocultos durante ambos 503. Se recorre recuperación tanto a pendiente como a confirmado. La regresión de efectivo consulta el handler público durante el fallo de pey y de nuevo dentro del lease, manteniendo el hecho local y sin consultas extra. Al retirar cada arreglo por separado en scratch, falla su regresión (QR visible o 503 donde debía conservarse el registro en caja). Las pruebas usan DynamoDB Local, FakePey y DOM simulado, sin acreditar render real.

Hace falta confirmar independientemente el nuevo commit antes de publicar. La quinta ronda adicional ya se consumió y el flujo global fija tres: otra ronda requiere autorización expresa; no se modifica el informe para aparentar una aprobación.

Verificación final de los arreglos de quinta ronda: `sh ~/.claude/bin/verify` correcto, con 62 pruebas JavaScript, 158 de backend, 19 de infraestructura, PHP y síntesis CDK; capacidad dentro de 10 RCU / 10 WCU sin ajustes nuevos.
