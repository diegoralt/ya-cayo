# Revisión fase 1 · dirección visual B

Revisor: Codex · GPT-6 · esfuerzo medium  
Fecha: 2026-12-14 (America/Mexico_City)  
Hash revisado: 57cbd8922430510e9d81ae1d7b0f53cf19f01688  
esfuerzo: medium · P0/P1/P2: 0/0/3

## Veredicto

Viable con tres observaciones P2 que conviene resolver en la síntesis antes del plan. No identifico bloqueantes P0/P1 en este intent según su modelo de amenaza (`intent.md:19`). El hash calculado con `git hash-object intent.md` coincide con la entrada.

Leí `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md` y las secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`. Apliqué el contrato de fuentes, revisión y límites de producción (`docs/agentes.md:5`, `docs/agentes.md:17`, `docs/agentes.md:22`). No leí informes de otros revisores ni sus planes.

**Managed login:** el alcance condicionado de `intent.md:13` es razonable. El repo ya usa la versión nueva, Essentials y `CfnManagedLoginBranding` (`infra/stack.py:91`, `infra/stack.py:101`, `infra/stack.py:111`). Colores, fondos, logo y botones tienen opciones documentadas; `Settings` y `Assets` se actualizan sin interrupción según [CloudFormation](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-cognito-managedloginbranding.html). Mantener los identificadores actuales permite cambiar el tema sin cambiar de pool o cliente.

No hay una opción documentada en las fuentes consultadas para cargar Manrope como fuente de los formularios ni insertar HTML/CSS arbitrario o tiles propios de pagos. Los tiles CoDi/efectivo/transferencia están pedidos para las páginas propias en `intent.md:12`, no para Cognito: esa distinción hace alcanzable el alcance. Conservar la fuente nativa del login es compatible con «tipografía disponible». Los atributos tipográficos permitidos dentro de un SVG no equivalen a cambiar la fuente de los campos. AWS limita las opciones al esquema y advierte que ignora claves ajenas; no debe darse por cumplida una personalización porque CDK acepte un JSON. Véase [editor y operaciones de branding](https://docs.aws.amazon.com/cognito/latest/developerguide/managed-login-brandingeditor.html#managed-login-brandingeditor-api).

**Correos:** Cognito sí admite etiquetas HTML en invitación y verificación por código, con máximo de 20 000 caracteres UTF-8 incluyendo el valor sustituido. Recuperación utiliza la plantilla de código. Esto permite HTML de marca sin cambiar SES ni introducir un trigger; no demuestra compatibilidad de un marcado que aún no está escrito. La documentación exige ambos marcadores en invitación y el código en verificación, como explica [AWS sobre plantillas](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pool-settings-message-customizations.html). Los puntos siguientes precisan el contrato y su comprobación.

## Bloqueantes (P0/P1: escenario → arreglo)

Ninguno identificado. Esta revisión evalúa la definición y factibilidad; no certifica una implementación ni autoriza un despliegue.

## Debería (P2)

1. **Resolver Manrope frente al backend excluido.** `intent.md:12` exige Manrope; `intent.md:15` y `intent.md:22` excluyen cambios de backend. La CSP real declara `default-src 'none'` sin `font-src` y restringe las hojas de estilo al origen (`backend/router.py:40`). Una fuente descargada, incluso embebida mediante URL `data:`, queda bloqueada por la directiva heredada; [MDN documenta esa herencia](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/font-src). Tampoco basta agregar un archivo: el empaquetado y servidor solo incluyen las páginas y `voice.js` (`infra/stack.py:22`, `backend/router.py:52`). **Resultado:** un equipo sin Manrope instalada muestra la fuente alternativa aunque los estilos declaren Manrope. **Arreglo:** decidir en el intent entre permitir el cambio mínimo de CSP y distribución de fuente, sin tocar lógica de pagos, o aceptar explícitamente una fuente alternativa para esta entrega. Verificar carga efectiva bajo las cabeceras reales, no solo la declaración CSS.

2. **Precisar los marcadores por tipo de correo.** `intent.md:14` pide que invitación y código/recuperación «siguen mostrando `{username}` y `{####}`», pero recuperación no tiene documentada la sustitución de `{username}`. El código actual ya los distingue: ambos en invitación y solo `{####}` en verificación/recuperación (`infra/stack.py:92`, `infra/stack.py:96`). **Resultado:** copiar una plantilla común con ambos marcadores puede dejar texto literal en el correo de recuperación. **Arreglo:** exigir `{username}` + `{####}` en invitación y únicamente `{####}` en código/recuperación; exigir que la persona reciba valores sustituidos, legibles y copiables. Mantener los marcadores literales correctos en las plantillas, incluidas las llaves dobles necesarias dentro de una f-string de Python.

3. **Hacer verificable el cierre de login y correos.** Los controles citados en `intent.md:16` dejan ese alcance sin una comprobación explícita. `visual-check` recorre páginas propias y termina con código cero incluso si reporta hallazgos (`test-support/visual-check.mjs:42`, `test-support/visual-check.mjs:48`); `connected-flow` imprime datos de un cobro simulado y también termina con cero (`test-support/connected-flow.mjs:25`, `test-support/connected-flow.mjs:29`). Su fixture declara que nunca contacta Cognito (`test-support/visual-fixture.mjs:2`). La prueba de infraestructura comprueba texto y marcadores, no recepción ni uso de credenciales (`infra/tests/test_stack.py:124`). **Arreglo:** definir evidencia de invitación → contraseña temporal → contraseña nueva → caja, y recuperación → correo con código → contraseña nueva → caja, en un entorno autorizado; si no puede ejecutarse, dejarlo NO VERIFICADO. Para HTML, acordar al menos un cliente de correo y comprobar lectura con imágenes bloqueadas y fuente alternativa. Para las páginas propias, fijar tamaños móvil/escritorio y zoom 200 %, exigir revisión de los hallazgos del render y comparar los importes/estados esperados del recorrido. El éxito del proceso por sí solo no acredita «sin regresiones».

## NO VERIFICADO

- No ejecuté `verification:`, render, recorrido, síntesis CDK, `cdk diff`, humo ni despliegue: esta fase tiene como entrada un intent, no una implementación candidata. No accedí a AWS ni a producción; la aprobación de Diego sigue exigida (`intent.md:16`, `intent.md:24`).
- No consulté los recursos fusionados del tema de la instancia mediante `DescribeManagedLoginBrandingByClient`. La disponibilidad exacta de opciones tipográficas y el render final requieren comprobación; no afirmo que Manrope sea configurable en ese pool.
- No hay en esta entrada un HTML candidato de correo que permita evaluar etiquetas, estilos y recursos concretos. La aceptación de HTML por Cognito no certifica cómo lo representará un cliente de correo ni que cargue Manrope.
- No accedí a la memoria ni al lienzo mencionados en `intent.md:9`. La fidelidad completa a B queda sin verificar más allá de los rasgos enumerados en `intent.md:12`. Conviene incorporar una referencia visual estable y los tokens restantes a los artefactos del cambio.
- `intent.md:23` incluye «pendientes de H6» sin enumerarlos ni enlazar su fuente. No contrasté su alcance con el requisito de no cambiar lógica (`intent.md:15`); deben identificarse en la síntesis para poder evaluar esa compatibilidad.
