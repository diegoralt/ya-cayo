# Uso del cambio

Inicio: 2026-12-11T04:50:05.000Z

Atribución: Codex tokens = solo input_tokens de sesiones con cwd en esta carpeta, incremento desde el inicio (cota inferior si se implementó desde la raíz); Codex pp = cuenta entera, indicativo (nominal + 1 pp por segmento), sin acotar descensos ni segmentos incompletos y sin freno; Claude = registros con cwd dentro del repo (incluye subagentes y worktrees), n/m si otro cambio tuvo archivos modificados (mtime: no detecta lectura ni sesiones sin archivos, cambia con checkout/pull) o hay registros sin cwd. n/m = no medible; nunca se lee como 0.

| fecha | fase | ventana | Claude M acum | Claude M fase | Codex tok M acum | Codex pp nominal | Codex pp indicativo | Codex pp indicativo fase | sesiones | nota |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-11T05:03 | plan | 2026-12-11T04:50→05:03 | 2.2 | 2.2 | 3.15 | 5.0 | 6.0 | 6.0 | 8452b12f,ee97c4b2,35302502 |  |
| 2026-12-11T05:12 | H1 | 2026-12-11T04:50→05:12 | 3.6 | 1.4 | 3.15 | 5.0 | 6.0 | 0.0 | 8452b12f,ee97c4b2,35302502 |  |
