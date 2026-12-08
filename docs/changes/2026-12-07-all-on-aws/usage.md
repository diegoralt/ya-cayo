# Uso del cambio

Inicio: 2026-12-08T00:41:02.000Z

Atribución: Codex tokens = solo input_tokens de sesiones con cwd en esta carpeta, incremento desde el inicio (cota inferior si se implementó desde la raíz); Codex pp = cuenta entera, indicativo (nominal + 1 pp por segmento), sin acotar descensos ni segmentos incompletos y sin freno; Claude = registros con cwd dentro del repo (incluye subagentes y worktrees), n/m si otro cambio tuvo archivos modificados (mtime: no detecta lectura ni sesiones sin archivos, cambia con checkout/pull) o hay registros sin cwd. n/m = no medible; nunca se lee como 0.

| fecha | fase | ventana | Claude M acum | Claude M fase | Codex tok M acum | Codex pp nominal | Codex pp indicativo | Codex pp indicativo fase | sesiones | nota |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-08T00:42 | fase1 | 2026-12-08T00:41→00:42 | 1.4 | 1.4 | 0.28 | 1.0 | 2.0 | 2.0 | 1e2a9a27,094ae790 |  |
| 2026-12-08T00:46 | fase2 | 2026-12-08T00:41→00:46 | 2.5 | 1.1 | 0.74 | 1.0 | 2.0 | 0.0 | 1e2a9a27,ce4cd0ab,094ae790 |  |
| 2026-12-08T01:07 | fase2-p1 | 2026-12-08T00:41→01:07 | 3.3 | 0.8 | 0.74 | 1.0 | 2.0 | 0.0 | 1e2a9a27,ce4cd0ab,094ae790 |  |
| 2026-12-08T01:33 | plan | 2026-12-08T00:41→01:33 | n/m | n/m | 0.74 | 1.0 | 2.0 | 0.0 | 1e2a9a27,agent-a9,ce4cd0ab,094ae790 | otro cambio activo: 2026-12-01-wordpress-bounty |
