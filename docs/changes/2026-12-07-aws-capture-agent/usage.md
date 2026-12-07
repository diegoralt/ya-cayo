# Uso del cambio

Inicio: 2026-12-07T18:03:49.000Z

Atribución: Codex tokens = solo input_tokens de sesiones con cwd en esta carpeta, incremento desde el inicio (cota inferior si se implementó desde la raíz); Codex pp = cuenta entera, indicativo (nominal + 1 pp por segmento), sin acotar descensos ni segmentos incompletos y sin freno; Claude = registros con cwd dentro del repo (incluye subagentes y worktrees), n/m si otro cambio tuvo archivos modificados (mtime: no detecta lectura ni sesiones sin archivos, cambia con checkout/pull) o hay registros sin cwd. n/m = no medible; nunca se lee como 0.

| fecha | fase | ventana | Claude M acum | Claude M fase | Codex tok M acum | Codex pp nominal | Codex pp indicativo | Codex pp indicativo fase | sesiones | nota |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-07T18:07 | fase1 | 2026-12-07T18:03→18:07 | n/m | n/m | 0.76 | 89.0 | 91.0 | 91.0 | 3fd2ef82,95fc0b8f | otro cambio activo: 2026-11-15-agente-v2 |
| 2026-12-07T19:46 | implementacion | 2026-12-07T18:03→19:46 | n/m | n/m | 0.76 | 91.0 | 93.0 | 2.0 | 3fd2ef82,493383eb,964c0c3c,agent-ae,95fc0b8f | otro cambio activo: 2026-11-15-agente-v2 |
