# Síntesis · fase 1

**Manda:** `intent.md` (pedido de Diego). Antecedentes: `review-claude.md`, `review-codex.md`. Hash del intent revisado: 57498314e007.

## Coincidencias
- Falta el «dónde» de A (no hay pestaña de pagos) y el universo de las listas paginadas (Claude P1-1/P1-2; Codex P2-1, P2-2).
- La lista llega completa y se pinta entera; paginar es de vista.

## Lo que Codex añade (se acepta)
- **P1 `checking`:** «por revisar» = `checking` **o** alguna de las cuatro banderas (`paymentIssues`). Un cobro «Consultando» sigue accesible desde las tres pestañas, sin abrir la hoja solo y sin perder el borrador.
- **P1 alcance de «nunca a más de un toque»:** `GET /orders` devuelve ≤ 20 cobros con QR (`backend/router.py:29,275,280`). La garantía cubre los cobros cargados; la hoja lo dice («últimos cobros cargados») y la recuperación histórica por folio queda en Reportes (`appendReportExceptions`). Sin tocar `backend/`.
- **P2 editor:** paginar desmontando filas haría que guardar borre los no mostrados. Se pagina **ocultando** (`hidden`), nunca desmontando: guardar lee todas las filas.
- **P2 menú:** las cantidades y el total salen de todo `catalog`; una fila con cantidad queda siempre visible.

## Decisiones (defaults míos; Diego las confirma al aprobar el plan)
1. **A = un cuarto botón «Pagos» en la barra, que no es una pestaña**: abre la hoja (C). Siempre presente; el contador solo aparece si hay algo por revisar. Así es descubrible y no cambia de tamaño la barra.
2. **Mostrar más acumula** (no reemplaza); página de 8; contador «8 de N cargados».
3. **D ya existe** en el detalle del cobro (estados con incidencia); se conserva y se prueba por contexto.
4. Las ventas pagadas normales ya viven en «Cobros CoDi recientes» (Reportes); salen de la hoja.
5. Fuera de alcance añadido: conciliación, polling, acciones de entrega/devolución, creación y registro manual; el carrusel horizontal de «En espera».

## Mapa hueco → paso → verificación
| Hueco | Paso del plan | Verificación |
|---|---|---|
| `checking` | H1 `reviewItems()` | prueba unitaria con `checking` solo y combinado con cada bandera |
| Universo ≤ 20 | H1 texto de la hoja + Reportes intacto | prueba del texto; prueba existente del acceso histórico |
| Editor/menú | H3 ocultar, no desmontar | guardar con filas ocultas conserva todo |
| Foco y refresco | H1–H3 | `connected-flow` (dialog, Escape, foco al disparador, refresco) |
| Frases intocables en contexto | H4 | prueba por incidencia en el detalle |

## Fase 2 (Codex, hash 0de9bfb7f9ad) y cierre
2 P1 y 3 P2 corregidos en `candidate-plan.md` v2. La verificación de cierre (`verification-p1-codex.md`, hash 15f21400922) dejó abiertos 2 P1 y 1 P2; se corrigieron en v3 (hash 1192184a068471b88247c7adcc8d5be8a68ce92b): `shownIds` conserva lo ya mostrado ante inserciones; el fixture sube a 10 pagos por revisar para superar el bloque de 8; la hoja pagina en vez de desplazarse (solo a zoom ≥ 200 % la hoja modal puede desplazarse). **No hay tercera verificación de cierre por tiempo (corte 14:30):** la revisión previa de la fase 4 (`pre-push-review.sh --effort high`) debe comprobar expresamente estos tres puntos.
