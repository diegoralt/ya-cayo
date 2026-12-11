# Uso del cambio

Inicio: 2026-12-08T16:50:07.000Z

Atribución: Codex tokens = solo input_tokens de sesiones con cwd en esta carpeta, incremento desde el inicio (cota inferior si se implementó desde la raíz); Codex pp = cuenta entera, indicativo (nominal + 1 pp por segmento), sin acotar descensos ni segmentos incompletos y sin freno; Claude = registros con cwd dentro del repo (incluye subagentes y worktrees), n/m si otro cambio tuvo archivos modificados (mtime: no detecta lectura ni sesiones sin archivos, cambia con checkout/pull) o hay registros sin cwd. n/m = no medible; nunca se lee como 0.

| fecha | fase | ventana | Claude M acum | Claude M fase | Codex tok M acum | Codex pp nominal | Codex pp indicativo | Codex pp indicativo fase | sesiones | nota |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-08T16:51 | intent | 2026-12-08T16:50→16:51 | 1.0 | 1.0 | 0.33 | 1.0 | 2.0 | 2.0 | 8171b6df,98915fb9 |  |
| 2026-12-08T17:18 | plan | 2026-12-08T16:50→17:18 | 4.0 | 3.0 | 0.94 | 2.0 | 3.0 | 1.0 | 13f77b6b,8171b6df,agent-a8,fef2d74c,15141655,98915fb9 |  |
