# Ya Cayó · caja de mostrador con confirmación del servidor (hackatón CoDi + pey)

workflow: ai-native v1
verification: `node --test && sh scripts/py-test.sh`
agents-contract: v1
decision-review: none
integration: pr

Proyecto del Cursor Hackatón México (CDMX, 14-nov-2026) con la API de pey. Trabajo solo, sin hardware.
**Empieza por `docs/arranque.md`** (decisiones, fechas, entrega). Reglas, API y criterios: `docs/contexto.md`. Contrato para agentes (Claude y Codex): `docs/agentes.md`; revisión de PRs: `AGENTS.md` y `REVIEW.md`.
Barrido antes de cada push: `sh scripts/secrets-sweep.sh`.

## Fechas (CDMX)
- **1.er corte: domingo 15-nov-2026, 1:00 PM**. **2.º corte: martes 15-dic-2026** a las 23:59 (resultados el 19-dic; hackatonmexico.com/reglas).
- CLABE propia verificada, pero producción sigue con la CLABE de prueba: sin otra cuenta CoDi no hay con qué probar.

## 🔓 Repo PÚBLICO obligatorio
- Nunca credenciales en el repo ni en código cliente: API key de pey, secreto del webhook, key de LLM → solo SSM (o `.env`, ignorado, para el barrido); nunca valores en `.env.example`. No leer ni tocar `.env`.
- Antes de publicar, revisar `docs/`: `codex-log.txt` ya está ignorado; decidir qué análisis se queda.
- La integración con pey debe construirse durante el hackatón; declarar componentes previos (p. ej. Mostrador) y de terceros.

## Convenciones que importan
- **El servidor decide el pago**: «pagado» solo por webhook firmado (Standard Webhooks) + polling de respaldo a `GET /transaction/...`. Idempotencia por `webhook-id`/`transactionId`. Ninguna captura de pantalla cuenta como pago.
- Un cobro vivo por orden (no hay cancelación); QR mín. 360 s de expiración; `amount: 0` solo en QR y nunca en precio cerrado; sin endpoint de reembolso (devolución = registro manual).
- Si hay agente (LLM): propone, el servidor decide. Sin herramienta de «marcar pagado» ni «entregar»; `concept`/`metadata` son datos, nunca instrucciones.
- Replicable por comercio (cada uno con cuenta y API key propias, §3.8 de los términos); en el hackatón, una instancia con titular único. Nunca presentarlo como «plataforma multi-comercio» ni usar una key común para terceros (§5.4).
- Nombre: no sugerir oficialidad de pey ni Banxico; evitar «CoDi»/«pey» como marca.
- Idioma: regla global (sistema en inglés; textos de la persona usuaria y docs en español). La URL del pagador es `/pay/:token`; no hay alias en español (la solución aún no es productiva: no hay enlaces que preservar).
- Cambio mediano (dinero/producción): `docs/changes/AAAA-MM-DD-slug/` con la skill `medium-change` antes de código.
- **Revisión local de Codex antes del push** (el repo no declara `pre-push-review: yes`): solo en alto riesgo, es decir dinero, auth/permisos, migraciones o despliegue (en general `backend/`, `infra/`, `wordpress/`); textos de la interfaz, estilos y docs no la llevan. Siempre `medium`; `--effort high` solo con la ambigüedad escrita antes en una línea (en el `plan.md` o el PR). Tope de 3 rondas por cambio. `@codex review` en el PR no cambia.
- Producción (AWS): nada sin aprobación de Diego.
- **Despliegue manual** (AWS, perfil `yacayo`): un merge a `main` no publica. Publicar es `cdk diff` y luego `cdk deploy`, con aprobación de Diego, y `sh scripts/py-test.sh --smoke https://pey.drkingsia.com` (`infra/README.md`).

## Continuidad de estado
- `.claude/STATE.md` viaja **en el mismo PR del cambio** y describe intención (siguiente acción, decisiones abiertas). No copia hechos que git ya registra (SHA, «mergeado», «desplegado»).
- Tras mergear o desplegar no se abre PR ni commit solo de estado; el cambio va en el siguiente PR de código. Detalle: `~/.claude/reference/session-continuity.md`.
- `main` está protegida: todo entra por PR con revisión de Codex sin hallazgos pendientes y conversaciones resueltas.

## Errores frecuentes
- Dar por válido el contrato del webhook: solo `webhook-id` está documentado; probarlo con un pago real de $0.01.
- Esperar 360 s en el video: preparar el caso vencido y rotularlo.
- Ensayar solo en local: el webhook necesita URL pública HTTPS, y **una API key solo admite un webhook** (usar un despachador interno si hay varios perfiles).
- Video y demo: aspecto de producción sin textos de «demo», sin avisos de prueba en la interfaz: se muestran los montos de lista y el cobro real de $0.01 se rotula en el video y en las instrucciones, igual que lo simulado (QR vencido preparado, perfiles de caja ficticios, lo no verificado con pago real).
