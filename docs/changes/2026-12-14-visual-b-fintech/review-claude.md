# Revisión fase 1 · intent

Implementó: Claude · Revisó: Claude (implementador, a ciegas del informe de Codex) · Sonnet 5.5
Hash revisado: 57cbd8922430510e9d81ae1d7b0f53cf19f01688
esfuerzo: medium · P0/P1/P2: 0/1/2

## Veredicto
Alcance claro; falta acotar qué es «lo más cercano que permita Cognito».

## Bloqueantes
- P1 «Tipografía» en el login: el tema de managed login puede no admitir Manrope; el criterio debe decir «la más cercana disponible» y no prometer Manrope allí. Arreglo: verificar en `cdk diff`/consola y declarar el límite en el plan.

## Debería
- P2 Correos: clientes de correo ignoran fuentes web; usar pila de sistema, estilos en línea, y probar `{####}`/`{username}` en un envío real.
- P2 Ventana: deploy ≤16:00 del 15-dic; el plan debe fijar hitos con orden (caja → pagador → Cognito/correos) para poder recortar desde el final.
