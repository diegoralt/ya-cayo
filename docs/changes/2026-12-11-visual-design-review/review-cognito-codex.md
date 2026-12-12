Revisó: codex · hash de entrada: 49e037993828113e41fb0d78fb4c300b64f50e03

# Revisión UX/UI móvil · acceso administrado de Cognito

**Veredicto:** hay continuidad parcial de marca y buen contraste, pero los controles visibles se reducen a 32 px de alto y el acceso pierde el nombre del producto, la orientación de regreso y la identidad de pestaña. Seis hallazgos: uno de severidad media y cinco baja; ninguno demuestra un bloqueo de autenticación. Las mejoras pequeñas no resuelven por sí solas el criterio táctil de 44 px.

**Rol:** revisor. Modelo de sesión: GPT-6; variante y esfuerzo efectivos **NO VERIFICADOS**, porque no están expuestos. No se implementaron cambios ni se ejecutaron pruebas de autenticación.

**Integridad de entrada:** se conserva arriba el hash indicado por Diego. No hay `entrada.md` en esta carpeta. `git hash-object intent.md` devuelve `b63bd49a85ad23313d74e38f576725d1dd157106`, distinto del hash aportado; no acredito que aquel hash corresponda al `intent.md` actual. Esta revisión sigue el encargo explícito de Cognito de la conversación.

## Evidencia y método

Rutas de código desde la raíz del repo. Abrí y miré individualmente los cuatro PNG mediante `view_image`:

| Ref. | Captura | Resultado de la inspección |
|---|---|---|
| C18 | [18-produccion-login-caja.png](capturas/18-produccion-login-caja.png) | Marca completa, tarjeta de entrada, acción rosa y «Usar otra cuenta». |
| C19 | [19-cognito-inicio-de-sesion.png](capturas/19-cognito-inicio-de-sesion.png) | Palomita, título, descripción, correo, contraseña, mostrar contraseña, enlace de recuperación y botón de acceso. |
| C19b | [19b-cognito-inicio-de-sesion-completa.png](capturas/19b-cognito-inicio-de-sesion-completa.png) | Archivo idéntico byte por byte a C19; no añade contenido inferior ni otro estado. SHA-256 de ambos: `b6c971bf229931deef1a067cfe33052cc0de0ffcdd517590a07bcf351d9c5838`. |
| C20 | [20-cognito-olvide-mi-contrasena.png](capturas/20-cognito-olvide-mi-contrasena.png) | Palomita, título, explicación de envío de código, correo y botones «Restablecer mi contraseña» / «Atrás». |

Todos miden 780 × 1688 píxeles de imagen. Usé el factor 2 indicado por Diego: medidas CSS = píxeles de imagen / 2. Los tamaños siguientes son de contornos visibles, con precisión aproximada de ±1 px CSS; no equivalen a medir áreas de activación invisibles. Extraje colores planos de los PNG con `pngjs` y calculé contraste sRGB WCAG: `(Lmayor + 0.05)/(Lmenor + 0.05)`, sin tomar bordes suavizados de letras como colores de texto.

Complementé las capturas con **GET públicos anónimos**, sin cookies de una cuenta, envío de formularios ni escritura de datos: `/config`, `/login?…lang=es`, el destino de su enlace `/forgotPassword?…` y sus CSS. Se guardaron solo en scratch fuera del repo. Evidencia transcrita de esos GET:

| Ref. | Observación pública comprobada |
|---|---|
| GET-01 | `/config` informa el host `yacayo-49a39da0.auth.us-east-1.amazoncognito.com`. No es el host de la caja `pey.drkingsia.com`. |
| GET-02 | Login: `<html lang="es">`, `<title>Inicio de sesión</title>`, logo con `alt="Logotipo del formulario"`; iconos de pestaña predeterminados `cognito-icon-favicon-ico-light.ico` y `cognito-icon-favicon-svg-light.svg`. |
| GET-03 | Correo: `type="email"`, `inputmode="email"`, etiqueta asociada; contraseña: `type="password"`, etiqueta asociada. Ambos declaran `autocomplete="on"`. Recuperación conserva correo e idioma; su título de pestaña es «¿Ha olvidado su contraseña?». |
| GET-04 | CSS servido: tamaño base 14 px, `--size-vertical-input-…:32px`; modo compacto reduce ese token a 28 px. Botones: línea de 20 px + padding vertical de 4 px por lado + bordes de 2 px = 32 px. No se observó una ampliación táctil en esas reglas. |
| GET-05 | El CSS de marca contiene fondo de página `#e9e6f2`, pero a anchos ≤483 px `.cognito-form-area` cubre el área con el fondo blanco del formulario. Explica el blanco móvil de C19/C20; no acredita un fallo de despliegue del branding. |

El intento de iniciar Chrome con Playwright terminó antes de abrir página: `browserType.launch: Target page, context or browser has been closed`. No repetí interacciones de producción. Se distinguen explícitamente evidencia de las capturas, configuración local, HTML/CSS público e interacción **NO VERIFICADA**.

Referencias previas: **Axx** remite a [review-coverage-access-codex.md](review-coverage-access-codex.md). Leí A01–A07, A19, A20 y A25. Sus problemas de carga, errores, sesión y retorno se citan, sin contarlos como nuevos G. La aportación aquí es el render móvil, sus medidas y colores, la recuperación visible y los límites concretos del branding.

## Matriz de cobertura

«OK» se limita a la evidencia nombrada: no certifica el flujo completo. El criterio táctil solicitado es ≥44 × 44 px; para texto normal se exige contraste ≥4.5:1 y para bordes significativos ≥3:1. El umbral de 44 px coincide con el criterio mejorado AAA; no presento esta revisión como una auditoría de conformidad WCAG AA. [W3C: tamaño de objetivo mejorado](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).

| ID | Elemento / configuración | Evidencia | Veredicto |
|---|---|---|---|
| M01 | Marca completa antes de salir | C18; `public/cashier.html:99` | OK: nombre y símbolo identificables. |
| M02 | Título «Entrar a la caja» | C18; `public/cashier.html:106` | OK: explica el destino. |
| M03 | Botón «Entrar con correo y contraseña» | C18; `public/cashier.html:108` | OK en reposo: altura visible ≈44 px, contraste 4.84:1. |
| M04 | «Usar otra cuenta» en entrada limpia | C18; `public/cashier.html:109` | HALLAZGO(A04): opción sin contexto, ya reportada. |
| M05 | Fallo inicial de JS / importación | `public/cashier.html:105`, `:206`, `:896` | HALLAZGO(A01): el acceso parte oculto. C18 no ejercita el fallo. |
| M06 | Transición a Cognito / intercambio al regresar | `public/cashier.html:243`, `:249`, `:262` | HALLAZGO(A02): sin estado pendiente explícito; comprobación estática. |
| M07 | Palomita de Cognito | C19/C19b/C20; `infra/logo.svg:1`; `infra/stack.py:113` | OK: sí hay símbolo propio y rosa de marca. |
| M08 | Nombre «Ya Cayó» dentro del acceso | C19/C20; `infra/logo.svg:2` | HALLAZGO(G02; amplía A25): no aparece el nombre. |
| M09 | Título «Iniciar sesión» | C19/C19b | OK: jerarquía clara, ≈24 px, 16.92:1. |
| M10 | «Inicie sesión en su cuenta.» | C19; `public/cashier.html:217` | HALLAZGO(G02/A25): cambia de tuteo a usted y de «entrar» a «iniciar sesión». |
| M11 | Etiqueta «Dirección de correo electrónico» | C19/C20 | OK: persistente, legible; no depende del placeholder. |
| M12 | Campo de correo / ejemplo `name@host.com` | C19/C20; `infra/stack.py:89` | HALLAZGO(G01): contorno 342 × 32 px. Ejemplo de formato entendible. |
| M13 | Semántica / teclado / autocompletado del correo | `infra/stack.py:89`; GET-03 | OK para HTML email/etiqueta/inputmode; teclado real y gestor NO VERIFICADOS, sin dispositivo ni interacción. |
| M14 | Etiqueta «Contraseña» | C19 | OK: identificada, contraste alto. |
| M15 | Campo de contraseña | C19; GET-03 | HALLAZGO(G01): contorno 342 × 32 px. Tipo password comprobado en HTML. |
| M16 | Placeholder «Ingrese la contraseña» | C19 | HALLAZGO(G02/A25): registro formal; contraste 5.43:1 correcto. |
| M17 | «Mostrar contraseña»: casilla y etiqueta | C19 | HALLAZGO(G01): casilla visible 16 × 16 px; área conjunta y activación NO VERIFICADAS. |
| M18 | «¿Ha olvidado su contraseña?» | C19 | HALLAZGO(G02/A25): tono distinto; contraste 7.24:1, enlace visible en dos líneas sin corte. |
| M19 | Área táctil del enlace de recuperación | C19; GET-04 | NO VERIFICADO: bloque visual de unas dos líneas de 20 px; no se midió su hitbox. Incluido en validación G01. |
| M20 | Botón «Iniciar sesión» | C19/C19b | HALLAZGO(G01): 342 × 32 px; contraste 4.84:1. |
| M21 | Envío, estado ocupado y prevención de doble envío | C19; `infra/stack.py:104` | NO VERIFICADO: no se pulsó enviar ni se escribieron datos. |
| M22 | Error por campo vacío / formato inválido | C19; GET-03 | NO VERIFICADO: no se envió el formulario; no se acredita copy, asociación, anuncio ni foco de error. |
| M23 | Credenciales incorrectas / cuenta deshabilitada / límite de intentos | `infra/stack.py:105` | NO VERIFICADO: requeriría probar autenticación o respuestas de cuenta. No se infieren mensajes desde diccionarios de traducción. |
| M24 | Error de red dentro del proveedor | C19; `infra/stack.py:102` | NO VERIFICADO: captura en reposo; no se interrumpió una petición. |
| M25 | Errores de configuración, OAuth, state o token al volver | `public/cashier.html:250`, `:253`, `:257`, `:261` | HALLAZGO(A03): mensaje genérico; revisión estática, sin reproducir retorno. |
| M26 | PKCE malformado y limpieza de URL | `public/cashier.html:251`, `:252` | HALLAZGO(A20): parseo anterior a limpieza; sin duplicar el hallazgo previo. |
| M27 | Recuperación disponible con correo | C20; `infra/stack.py:90` | OK: camino visible y configuración EMAIL_ONLY. Entrega real no acreditada. |
| M28 | Título «¿Ha olvidado su contraseña?» | C20 | HALLAZGO(G02/A25): formal; título completo sin truncamiento a 390 px. |
| M29 | Explicación del código y restablecimiento | C20 | OK en contenido: explica envío de código y finalidad antes de pedir correo; el tuteo se trata en G02. |
| M30 | Correo de recuperación | C20 | HALLAZGO(G01): 342 × 32 px; etiqueta visible y contraste suficientes. |
| M31 | «Restablecer mi contraseña» | C20 | HALLAZGO(G01): 342 × 32 px. Copy largo completo; no confirma que se haya enviado un código. |
| M32 | «Atrás»: apariencia | C20; `infra/stack.py:53` | HALLAZGO(G03): secundario azul predeterminado; contraste suficiente, contorno de 32 px tratado en G01. |
| M33 | «Atrás»: destino y preservación del intento | C20; `public/cashier.html:246` | NO VERIFICADO: no se ejecutó navegación ni se comprobó conservación de state/PKCE. |
| M34 | Código recibido / pantalla de código / contraseña nueva | `infra/stack.py:96`; C20 solo muestra el paso inicial | NO VERIFICADO: no se solicitó ni recibió correo. |
| M35 | Código erróneo, vencido, reenvío, correo sin verificar o cuenta inexistente | `infra/stack.py:90`, `:105` | NO VERIFICADO: no se enviaron datos ni códigos. |
| M36 | Plantilla del correo de verificación / recuperación | `infra/stack.py:96` | HALLAZGO(G06): contiene código sin instrucción para continuar; solo plantilla local. |
| M37 | Invitación con contraseña temporal | `infra/stack.py:92` | OK en plantilla: marca, URL de caja, correo y cambio de contraseña explicados en tuteo. Correo recibido NO VERIFICADO. |
| M38 | Primer acceso / contraseña temporal vencida / cambio obligatorio | `infra/stack.py:92` | NO VERIFICADO: requiere cuenta y envío de datos. |
| M39 | MFA / segundo factor | `infra/stack.py:88` | NO VERIFICADO: no se recorrió sesión; esta captura no demuestra presencia, ausencia ni calidad de MFA. |
| M40 | Registro público | C19/C20; `infra/stack.py:89` | OK: no se ofrece crear una cuenta; altas administradas coherentes con configuración. |
| M41 | Retorno autorizado a la caja | `infra/stack.py:103`, `:108`; `public/cashier.html:246`, `:258` | OK en configuración/código: callback raíz de caja y `show()` al obtener token. Flujo real NO VERIFICADO. |
| M42 | Orientación para cancelar / volver a caja sin autenticarse | C19/C19b/C20; `public/cashier.html:105` | HALLAZGO(G02; amplía A25): sin enlace visible «Volver a la caja» ni aviso previo sobre cómo regresar. |
| M43 | Identidad al regresar / cuenta sin negocio | `public/cashier.html:219`, `:227`, `:99` | HALLAZGO(A04/A07): recuperación e identidad ya reportadas; no se abrió sesión. |
| M44 | Sesión vencida / `signedOut` | `public/cashier.html:211`, `:217`, `:893` | HALLAZGO(A05): aviso omite descarte de trabajo, ya reportado; vencimiento real NO VERIFICADO. |
| M45 | Salir / usar otra cuenta / regreso desde logout | `public/cashier.html:264`, `:269`; `infra/stack.py:108` | HALLAZGO(A06): no comunica tránsito/fallo remoto; destino raíz configurado, cierre real NO VERIFICADO. |
| M46 | Atrás del navegador tras salir | `public/cashier.html:270` | OK en intención de código: recarga al recuperar página de memoria; comportamiento con sesión real NO VERIFICADO. |
| M47 | Título de pestaña de caja | `public/cashier.html:7` | HALLAZGO(A19): fijo «Ya Cayó · caja», ya reportado. |
| M48 | Títulos de pestaña de Cognito | `infra/stack.py:111`; GET-02/03 | HALLAZGO(G04; amplía A19): genéricos y sin nombre de producto; personalización del título no acreditada. |
| M49 | Favicon de Cognito | `infra/stack.py:113`; GET-02 | HALLAZGO(G04): se configura solo FORM_LOGO y se sirven favicons predeterminados de Cognito. |
| M50 | Dominio de autenticación | `infra/stack.py:99`, `:101`; GET-01 | HALLAZGO(G05; amplía A25): host del proveedor con sufijo, distinto del host de caja. |
| M51 | Rosa, tinta y contraste | C19/C20; `infra/stack.py:49` | OK: colores principales de marca y todos los pares visibles medidos superan su umbral. |
| M52 | Fondo blanco móvil frente a lavanda de caja | C18/C19/C20; `infra/stack.py:54`; GET-05 | OK como superficie legible; el fondo de formulario cubre la página en móvil. No es evidencia suficiente de deriva de configuración. |
| M53 | Jerarquía, márgenes y contenido a 390 px | C19/C19b/C20 | OK: márgenes de 24 px, campos alineados, una acción principal, contenido completo sin desplazamiento horizontal visible. |
| M54 | Español del proveedor | C19/C20; `public/cashier.html:246` | OK: `lang=es`, compatible con ESSENTIALS y managed login; la consistencia de trato queda en G02. |
| M55 | Idioma de documento / nombres accesibles | `public/cashier.html:2`; GET-02/03 | OK en HTML: español y etiquetas de campos. Alt genérico del logo no comunica marca; ver G02. |
| M56 | Foco, orden de Tab, lector, anuncio de errores | C19/C20 solo muestran reposo | NO VERIFICADO: no hay prueba interactiva ni de tecnología asistiva; un borde azul de botón no acredita foco. |
| M57 | Zoom 200 %, teclado abierto, notch, sol, iOS/Android reales | C19/C20 a 390 × 844 sin teclado | NO VERIFICADO: emulación/capturas estáticas no ejercitan esos estados. |
| M58 | Plan y mecanismo de personalización | `infra/stack.py:91`, `:102`, `:111` | OK: ESSENTIALS, NEWER_MANAGED_LOGIN y CfnManagedLoginBranding por cliente; no se propone migrar al hosted UI clásico. |

## Mediciones

| Elemento | Contorno visible en CSS px | Posición aproximada (x, y) | Resultado frente a 44 px |
|---|---|---|---|
| C18 Entrar | 328 × 44 | 31, 134 | Cumple visualmente. |
| C18 Usar otra cuenta | 156 × 44 | 31, 178 | Cumple visualmente. |
| C19 correo | 342 × 32 | 24, 219 | Alto menor a 44. |
| C19 contraseña | 342 × 32 | 24, 295 | Alto menor a 44. |
| C19 casilla de mostrar contraseña | 16 × 16 | 24, 333 | La etiqueta puede ampliar activación: NO VERIFICADO. |
| C19 Iniciar sesión | 342 × 32 | 24, 391 | Alto menor a 44. |
| C20 correo | 342 × 32 | 24, 263 | Alto menor a 44. |
| C20 Restablecer mi contraseña | 342 × 32 | 24, 315 | Alto menor a 44. |
| C20 Atrás | 342 × 32 | 24, 355 | Alto menor a 44; separación con primario ≈8 px. |

No cuento el ancho grande como compensación del alto pequeño. El formulario de acceso termina hacia y=423 CSS px y el de recuperación hacia y=387; hay espacio visible para controles mayores sin aumentar el alto hasta 844 px. La pantalla con teclado abierto sigue NO VERIFICADA.

| Par medido en C19/C20 | Contraste | Evaluación |
|---|---:|---|
| Título `#1d1a2f` / blanco `#ffffff` | 16.92:1 | OK. |
| Etiquetas y «Mostrar contraseña» `#000716` / blanco | 20.15:1 | OK para texto normal. |
| Ayuda `#414d5c` / blanco | 8.60:1 | OK para texto normal. |
| Placeholder `#5f6b7a` / blanco | 5.43:1 | OK para texto normal. |
| Enlace `#a8174f` / blanco | 7.24:1 | OK para texto normal. |
| Blanco / botón `#d6246e` | 4.84:1 | OK para texto normal; conservarlo. |
| Borde de campo/casilla `#7d8998` / blanco | 3.56:1 | OK para identificar control. |
| Texto/borde «Atrás» `#0972d3` / blanco | 4.82:1 | OK; G03 es consistencia, no falta de contraste. |
| Propuesta de tinta `#1d1a2f` / lavanda `#e9e6f2` | 13.75:1 | OK para wordmark o estado secundario. |

## Hallazgos G

Tamaños individuales: **RÁPIDO ≤2 h**, **MEDIO ≤1 día**, **GRANDE: no comprometer antes del 15-dic-2026 23:59 CDMX**. Incluyen revisión del ajuste; no afirman disponibilidad de despliegue ni validación con una cuenta. «Media» expresa dificultad móvil o recuperación; «Baja», orientación/consistencia. No se asignan P0/P1 de revisión de código a problemas cosméticos.

### G01 · Media · Controles móviles con 32 px de alto · GRANDE para garantizar ≥44 px

**Evidencia:** C19/C19b y C20, mediciones anteriores; C18 ofrece ≈44 px; `public/cashier.html:15` declara `min-height:44px`. GET-04 confirma que los estilos del proveedor usan 32 px, incluso fuera del modo compacto. El tamaño se reduce justo cuando se pide escribir una contraseña. La casilla se ve de 16 px y comparte fila con recuperación; el área conjunta de su etiqueta no se ha medido.

**Propuesta concreta:** objetivo de aceptación de campos y botones **48 px de alto**, etiqueta/casilla **≥44 × 44 px**, recuperación con **≥44 px de alto** y separación de **8 px**, texto de entrada **16 px**. Conservar blanco/rosa `#d6246e` (4.84:1). Antes de darlo por corregido, medir `getBoundingClientRect()` y activación de bordes de cada control, incluida la etiqueta de mostrar contraseña, a 390 px.

**Límite de CDK:** el ajuste documentado `settings.categories.global.spacingDensity="REGULAR"` evita compactar; **no garantiza 44 px**: el CSS regular observado ya usa 32. No hay aquí una propiedad de altura arbitraria de branding acreditada; no proponer `minHeight` ni CSS libre como si Cognito los aceptara. La referencia expone densidad, colores y radios, no una solución demostrada para esos 48 px. [API de branding y ejemplo de Settings](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateManagedLoginBranding.html).

El hallazgo visual está comprobado; un área invisible ≥44 px sigue **NO VERIFICADA** y podría cambiar la evaluación táctil. Si Cognito no ofrece una opción soportada que alcance el objetivo al medirlo, cumplirlo requeriría una interfaz propia con login, recuperación y primer acceso completos: **GRANDE**, fuera del corte por alcance de autenticación. No se recomienda reemplazarla apresuradamente ni declarar cerrado G01 solo por fijar REGULAR. Aporta la medición que I277 del informe previo dejó sin verificar.

### G02 · Baja · La transición pierde nombre, tono y orientación de regreso · MEDIO

**Coincide con A25**, ahora comprobado visualmente. C18 dice «Ya Cayó / Entrar a la caja»; C19/C20 conservan el símbolo, pero no el nombre. «Inicie», «Ingrese», «su cuenta» y «¿Ha olvidado…?» contrastan con «Tu sesión terminó. Entra de nuevo» (`public/cashier.html:217`) y las invitaciones en tuteo (`infra/stack.py:93`). No hay enlace visible «Volver a la caja» en C19/C19b; C20 solo ofrece «Atrás», sin nombrar su destino. No se demuestra que Atrás del navegador falle: falta orientación explícita.

**Propuesta concreta dentro del alcance pequeño:** sustituir el asset FORM_LOGO por palomita + wordmark «Ya Cayó», SVG de **160 × 48**, texto en trazados `#1d1a2f` y símbolo `#d6246e` sobre blanco (16.92:1 para el nombre). Mantener `components.form.logo.enabled=true` y la asociación de `CfnManagedLoginBranding` al mismo cliente (`infra/stack.py:111`). El CSS público limita ese logo a 60 px de alto y 240 px de ancho: esa proporción cabe; verificar que no se recorta al implementarlo. No convertir el logo en una imagen de instrucciones.

En `#login`, antes del CTA, texto de **16 px** en tinta: **«Usa el correo con el que te dieron acceso. Te llevaremos al inicio de sesión de Ya Cayó y después volverás a esta caja.»** Añadir ayuda: **«Para volver sin entrar, usa Atrás del navegador.»** El retorno por historial debe comprobarse antes de publicar esa instrucción. Distribuir como punto de entrada la URL de la caja, no enlaces directos a Cognito: esta ayuda previa no alcanza a quien llegue directamente al proveedor. Complementar con los estados de A02 y la recuperación de A03; no crear otro hallazgo por ellos.

**Límite real:** el editor no permite reescribir los textos del proveedor; `lang=es` localiza, no cambia a tuteo. No ofrecer un falso ajuste `text`/`copy` en `login_style()`. No se ha acreditado un enlace externo arbitrario «Volver a la caja» en el esquema de branding; un footer con logo no equivale a tenerlo. Una UI propia con copy **«Entrar a la caja»**, **«Correo»**, **«Contraseña»**, **«Mostrar contraseña»**, **«¿Olvidaste tu contraseña?»**, **«Enviar código»** y **«Volver a la caja»** sería GRANDE. [AWS: textos y localización del editor](https://docs.aws.amazon.com/cognito/latest/developerguide/managed-login-brandingeditor.html#managed-login-brandingeditor-text).

La mitigación MEDIO conserva el trato propio en la caja y explica la transición; no promete eliminar el usted de Cognito. El alt genérico permanece como límite del proveedor: añadir texto accesible al SVG no demuestra que cambie el alt del `<img>`.

### G03 · Baja · «Atrás» conserva el azul del proveedor · RÁPIDO

**Evidencia nueva:** C20 muestra texto y borde azul `#0972d3`, mientras la caja usa tinta en secundarios y rosa en primarios (`public/cashier.html:15`; C18). `infra/stack.py:53` personaliza primario y enlaces, pero no `secondaryButton`. El azul mide 4.82:1: no es un problema de legibilidad ni se pide eliminar el foco accesible.

**Ajuste concreto**, dentro de `login_style()["components"]`, preservando los otros componentes:

```python
"secondaryButton": {
    "lightMode": {
        "defaults": {
            "backgroundColor": "ffffffff",
            "borderColor": "1d1a2fff",
            "textColor": "1d1a2fff",
        },
        "hover": {
            "backgroundColor": "e9e6f2ff",
            "borderColor": "1d1a2fff",
            "textColor": "1d1a2fff",
        },
        "active": {
            "backgroundColor": "e9e6f2ff",
            "borderColor": "1d1a2fff",
            "textColor": "1d1a2fff",
        },
    },
},
```

Tinta/blanco **16.92:1** y tinta/lavanda **13.75:1**. Conservar el foco azul del proveedor como indicador distinguible sobre blanco; comprobar foco después del cambio. Copy «Atrás» permanece administrado. El esquema documenta estos estados de `secondaryButton`. [AWS: Settings de botones secundarios](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_CreateManagedLoginBranding.html). La altura se resuelve o mantiene abierta en G01.

### G04 · Baja · Pestaña sin identidad de Ya Cayó · RÁPIDO para favicon

**Amplía A19:** aquel informe revisó títulos/favicon de caja y pagador. Aquí GET-02/03 comprueba «Inicio de sesión» / «¿Ha olvidado su contraseña?» y favicons predeterminados de Cognito. Las capturas headless no muestran la interfaz de pestañas, de modo que la apariencia en el selector de apps sigue NO VERIFICADA. `infra/stack.py:113` carga únicamente FORM_LOGO.

**Ajuste concreto:** mantener el wordmark de G02 como FORM_LOGO y añadir una **palomita sola**, diseñada para **32 × 32**, como `AssetTypeProperty(category="FAVICON_SVG", color_mode="LIGHT", extension="SVG", bytes=...)`. En `settings.components`, incluir `"favicon": {"enabledTypes": ["SVG"]}`. Conservar rosa `#d6246e` y palomita blanca; no usar el wordmark reducido como favicon. Si se habilita ICO también, adjuntar su asset `FAVICON_ICO`; no dejar el icono antiguo como alternativa activa. [AWS: categorías y formatos de assets](https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_AssetType.html).

Título deseado: **«Entrar · Ya Cayó»** / **«Recuperar contraseña · Ya Cayó»**. **NO VERIFICADO como opción de configuración del managed login**: no hay una propiedad de título demostrada en el material revisado. No prometerla ni confundir favicon con título. Se puede mejorar el reconocimiento con el favicon antes del corte, dejando el título genérico como limitación residual. La caja sí controla sus propios títulos conforme a A19.

### G05 · Baja · Host técnico distinto del de la caja · GRANDE

**Coincide con A25 en el cambio de dominio; añade comprobación y alcance de la solución.** GET-01 confirma `yacayo-49a39da0.auth.us-east-1.amazoncognito.com`; `infra/stack.py:101` configura un prefijo de Cognito. C19/C20 no incluyen barra del navegador y por sí solas no acreditan el host. La dirección incluye «yacayo», pero expone sufijo/región/proveedor y no conserva el dominio de la caja. No es evidencia de una vulnerabilidad ni de que el dominio sea fraudulento.

**Propuesta después del corte:** subdominio propio **`auth.drkingsia.com`**, candidato bajo la misma raíz que la caja; disponibilidad y certificado **NO VERIFICADOS**. No se presume comprado un dominio nuevo de Ya Cayó. Añadir un dominio de Cognito con `custom_domain=cognito.CustomDomainOptions(domain_name="auth.drkingsia.com", certificate=login_cert)` y `managed_login_version=cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN`. `login_cert` debe cubrir ese hostname en ACM **us-east-1**; no presumir que el certificado actual de API Gateway lo cubre. Crear el DNS correspondiente al endpoint CloudFront de Cognito; comprobar el A del dominio padre. [AWS: requisitos de dominio propio](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-add-custom-domain.html), [CDK: UserPoolDomainOptions](https://docs.aws.amazon.com/cdk/api/v2/python/aws_cdk.aws_cognito/UserPoolDomainOptions.html).

Actualizar `COGNITO_URL` para que `/config` publique el dominio elegido (`infra/stack.py:136`); revisar login, token y logout del mismo recorrido. Conservar callback/logout `https://pey.drkingsia.com/`, cliente y pool existentes. Planificar convivencia/transición y reversa del dominio, sin reemplazar el pool. La mejora requiere certificado, DNS y validación del ciclo completo; para esta entrega se clasifica GRANDE, no como un cambio de texto de dos horas. La mitigación antes del corte es G02. No se modificaron DNS ni AWS.

### G06 · Baja · El correo con código no indica cómo continuar · RÁPIDO

**Evidencia nueva de configuración, no de correo recibido:** `infra/stack.py:96` configura el asunto «Tu código de Ya Cayó» y un cuerpo que solo entrega el código. Al cambiar de app para leerlo, falta la instrucción de regresar y escribirlo. C20 sí explica que se enviará un código, pero ese contexto no acompaña a la plantilla. No afirmo que la entrega, remitente o carpeta de spam hayan fallado.

**Ajuste concreto de CDK:** en `UserVerificationConfig`, asunto **«Tu código para la caja de Ya Cayó»** y cuerpo **«Tu código para la caja de Ya Cayó es {####}. Vuelve a la pantalla de acceso donde lo solicitaste y escríbelo para continuar. Si no solicitaste este código, ignora este mensaje.»** Mantener `{####}` y un texto neutro porque la configuración se comparte entre verificación y recuperación; no llamarlo exclusivamente «código para cambiar la contraseña». No inventar plazo de caducidad ni añadir un enlace que pierda el intento de recuperación.

La invitación temporal (`infra/stack.py:92`) ya explica dónde entrar y que se elegirá una contraseña nueva: conservarla. Recepción y render de ambos correos, sustitución de marcadores y continuidad tras volver desde el correo: **NO VERIFICADOS**. Para validar después hará falta una cuenta de prueba autorizada; no se pidió ni envió correo en esta revisión.

## Qué puede cambiarse y qué queda limitado

| Necesidad | Superficie real | Decisión para este corte |
|---|---|---|
| Logo con nombre | FORM_LOGO en assets de CfnManagedLoginBranding | G02, MEDIO. |
| Colores de botones y enlaces, radio, foco | `settings` de branding por componente | G03, RÁPIDO; conservar contrastes existentes. |
| Fondo móvil lavanda | Fondo del formulario, además del fondo de página | Posible ajuste de marca; no necesario para legibilidad. No se cuenta como hallazgo. |
| Favicon propio | Asset FAVICON_SVG y tipos habilitados | G04, RÁPIDO. |
| Español | `lang=es` en autorización; plan ESSENTIALS y versión nueva ya declarados | Conservar. AWS documenta español y persistencia de idioma mediante cookie. [Localización de managed login](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-managed-login.html#managed-login-localization). |
| Tuteo / etiquetas / placeholders / errores del proveedor | Textos administrados, no reescritura libre desde branding | G02 mitiga desde caja. UI propia: GRANDE. |
| Alto ≥44 px / fuente 16 px | No se acreditó ajuste arbitrario soportado; REGULAR no basta según CSS servido | Mantener G01 abierto; no declarar conformidad táctil. |
| Título de pestaña y enlace libre de regreso | No se acreditó ajuste soportado en managed login | Límite explícito; no insertar propiedades imaginarias ni usar enlaces legales como navegación. |
| Mensajes por correo | `UserInvitationConfig` / `UserVerificationConfig` | G06, RÁPIDO para plantilla; recepción pendiente. |
| Dominio propio | Dominio de user pool + ACM + DNS + URL de autenticación | G05, GRANDE. |
| Carga, errores y regreso de OAuth/logout en caja | Código propio `signIn`, `finishSignIn`, `signedOut`, `signOut` | Atender A01–A07/A20 en su trabajo original; no resueltos por cambiar branding. |

Prioridad dentro del corte: G02 para continuidad, G03/G04 para completar identidad visual y G06 para orientar al volver del correo. Mantener registrados G01 y G05 con sus límites; tamaños individuales no equivalen a una promesa de entregar la suma antes del plazo.

## NO VERIFICADO y fuentes leídas

No se inició sesión, no se escribieron credenciales ni otros datos, no se envió formulario, no se solicitó código y no se accedió a `.env*`. No se verificaron credenciales inválidas, MFA, mensajes y foco de error, cambios de contraseña temporal, código vencido/reenvío, correo recibido, entrega y remitente, gestor de contraseñas, cierre remoto real, reentrada con cookies, retorno autenticado ni expiración de doce horas. No se certifica seguridad de autenticación ni accesibilidad completa a partir de estas capturas.

Normativa leída: `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`, `docs/agentes.md` desde la raíz, `docs/arranque.md`, `docs/contexto.md`, `intent.md`; secciones «Revisión cruzada» y «Modelo y esfuerzo» de `~/.claude/reference/ai-native-workflow.md`; regla de contenido no confiable. Skills aplicadas: `web-design-guidelines` con su copia local fijada y `aws-auth`. Código leído: branding, dominio, plan, plantillas y cliente en `infra/stack.py`; `infra/logo.svg`; acceso, finalización, sesión vencida, cierre y sección login en `public/cashier.html`. Informe previo aplicado: `review-coverage-access-codex.md`, A01–A07, A19, A20 y A25.

Este es un informe de revisión, sin cambios de código. No se ejecutó `node --test && sh scripts/py-test.sh`: no verifica las capturas ni sustituye los flujos interactivos pendientes. Único archivo del repo escrito: este informe; mediciones y descargas públicas quedaron en scratch. Ningún commit, publicación ni cambio de producción.
