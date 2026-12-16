Implementó: claude · Revisó: claude (propia) · claude-sonnet-5-5 / medium · 2026-12-15 · Hash revisado: 8c56d4dce5a36ece8b509a008bd42b1290ba1bdd
esfuerzo: medium · P0/P1/P2: 0/0/2

- P2 `getVoices()` puede venir vacío al inicio: consultarlo en cada lectura y conservar la voz por defecto.
- P2 Una voz remota puede fallar sin conexión: tras un error, volver a la voz por defecto.
