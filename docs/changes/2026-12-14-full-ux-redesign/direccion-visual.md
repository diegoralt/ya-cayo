# H2 · Dirección visual (borrador para elegir)

Referencia de negocio: **neutra/genérica** (decisión de Diego, 2026-12-14). Vistas en el emulador Pixel_9_Pro a 390 px con el fixture; capturas locales en `capturas/h2/` (ignoradas por git; las genera `node test-support/palette-preview.mjs`, que solo sobrescribe tokens de `:root`).

## Alternativas de color (solo cambian tokens)
| | Acento `--ac` | Tinta | Fondo | Blanco sobre acento | Acento sobre fondo |
|---|---|---|---|---|---|
| Actual (magenta) | #d6246e | #1d1a2f | #e9e6f2 | 4.84 | 3.94 |
| **A · Pizarra** | #2b5f8e (hover #1f4468) | #1b2733 | #eaeef2 | 6.71 | 5.75 |
| **B · Verde azulado** | #0e6b6b (hover #0a4f4f) | #13262a | #e8eeee | 6.30 | 5.37 |

- Los semánticos (ok verde, warn ámbar, bad rojo) **no cambian**: «pagado» debe seguir siendo el único verde fuerte. Riesgo de B: su acento se acerca al verde de «Pagado»; A no tiene ese riesgo. **Recomendación: A.**
- Solo muda la identidad (acento, tinta, fondo, líneas, info); el logotipo inclinado y la tipografía se conservan (la revisión del 11-dic los dio por buenos).

## Pendiente de limpiar en T1 (colores fijos que no siguen los tokens)
Rosa `#fff7fb` y borde `#b81d5f` en «¿Qué vas a cobrar?», borde lila `#b8b3ee` del aviso informativo, `#8c86a6`, y los bordes de ok/warn/bad (`#7fcfae`, `#e6c36b`, `#e49a9d`). Pasan a tokens para que el cambio de paleta sea de una línea.

## Contrato de textos y tokens
`test/money-copy.test.js` (frases de dinero y rótulos de simulación) y `test/design-tokens.test.js` (mismos tokens en caja y pagador; contraste ≥ 4.5:1 texto, ≥ 3:1 acento). Limitación: money-copy comprueba el texto fuente de las páginas, no los valores del servidor; eso queda en las pruebas de estados existentes.

## Decisión de Diego
Elegir A, B o mantener el actual. Con la elección arranca T1.
