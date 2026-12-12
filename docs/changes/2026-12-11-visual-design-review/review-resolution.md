# Resolución de la revisión de H1a

La revisión independiente de `d3c3a097ecafd0273db579abf9ed9fe5ab2dd141` no encontró bloqueantes y reportó dos P2 (`review-diff-codex.md`). Se aceptan ambos:

- **Continuidad:** se retiró de `.claude/STATE.md` la afirmación de publicación; se conservan los pendientes de entrega y las decisiones abiertas.
- **Nombres técnicos:** Qwen generó el renombre de los identificadores nuevos del pagador: `recargar` → `reloadQr`, `comoPagar` → `paymentHelp`, `TITULO` → `TITLES`. Se actualizaron HTML, JavaScript y pruebas; los textos visibles permanecen en español. Los identificadores anteriores a H1a no se renombraron.

La suite completa volvió a pasar después de este ajuste: 59 pruebas JavaScript, 151 del backend, 19 de infraestructura, plugin PHP y síntesis de CDK. El barrido de secretos continúa **NO VERIFICADO**: requiere resolver la autorización de la lectura interna de `.env` antes del push. La revisión local no lo sustituye, ni autoriza integrar o desplegar.

## Segunda ronda

Se aceptan los dos P2 de `review-diff-round2-codex.md`: la variable nueva `estado` de la prueba se renombra a `stateMessage`; se añade la recuperación automática completa al test persistente. La secuencia verifica error de imagen, persistencia del aviso durante el polling, clic real del botón, imagen visible otra vez y exactamente tres GET al mismo token. La comprobación por mutación en un scratch confirma que retirar el manejador hace fallar esa prueba. Además se prueba el 404: oculta tarjeta y ayuda y detiene el polling. Los identificadores DOM preexistentes no se renombraron.
