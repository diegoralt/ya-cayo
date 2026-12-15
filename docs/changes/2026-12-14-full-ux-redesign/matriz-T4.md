# Matriz T4 · pagador

- **SHA del código bajo prueba:** el commit de la rama `feat/ux-t4-payer` que contiene este archivo. Producción al abrir la tanda: `753b22a` (T3 desplegado, humo en verde).
- **Alcance:** AU-12. El enlace «sitio de CoDi (abre otra pestaña)» pasa de enlace en línea de 16 px a un enlace propio, en su línea, con alto mínimo de 44 px (`.more-link`). El texto es el mismo, repartido en dos líneas.
- **No tocado:** ningún texto, estado ni lógica de dinero del pagador (pagado, pendiente, vencido, tardío, duplicado, importe distinto, enlace inválido, titular, monto, QR, sello); backend, API. La auditoría (H1) los encontró bien y los marca como «conservar tal cual».
- **Entorno:** emulador Pixel_9_Pro y fixture local. NO VERIFICADO: celular de Diego, producción, lectores de pantalla, pago real.

| # | Verificación | Esperado | Observado | Estado |
|---|---|---|---|---|
| 1 | `sh ~/.claude/bin/verify` | verde | Node y py-test en verde | OK |
| 2 | Render 390 px (`visual-check.mjs`, todos los estados del pagador y las tres pestañas de la caja) | sin hallazgos | 0 hallazgos | OK |
| 3 | Zoom 200 % | sin hallazgos | 0 hallazgos | OK |
| 4 | Teclado en `/pay/waiting` (Tab y Enter reales por CDP) | el enlace se alcanza y es visible | Tab llega a «¿Aún no tienes CoDi?»; Enter lo abre; el siguiente Tab llega al enlace (46 px de alto, visible, sin tapar) | OK |
| 5 | Recorrido básico sobre este candidato (`connected-flow.mjs`, emulador, fixture): caja crea 4× Café → pagador → `/__pay` → caja | mismo titular y monto en ambas; pendiente y luego pagado | Caja: «$120.00», titular «Cafetería La Prueba», «Esperando el pago… Una captura de pantalla no cuenta como pago». Pagador pendiente: mismo titular, «$120.00 MXN», misma advertencia. Pagador pagado: «Ya cayó tu pago… Confirmado por el servidor». Caja: la bandeja lista «Ver cobro #101 · 4× Café · $120.00 · Pagado» | OK en fixture |
| 5b | Repetir la acción y estados vencido/tardío/duplicado/importe distinto | sin segundo cobro ni entrega; textos intactos | No se repiten en este recorrido: los cubren las pruebas existentes (`cashier-sale` y `cashier-certainty` para el doble toque y la creación incierta; `money-copy` y las pruebas del backend para duplicado, tardío e importe distinto). T4 no toca su texto ni su lógica | Cubierto por pruebas, no por este recorrido |
| 6 | `cdk diff` | solo código de la Lambda | Pendiente. Ruido conocido: el diff de plantillas de Cognito («?» contra acentos) reaparece en cada corrida; comprobado el 15-dic que el pool vivo no cambia (modificado por última vez el 11-dic) y que el deploy no lo toca | Pendiente |

**Prueba manual de Diego (pendiente):** en la página de pago de un cobro pendiente, abrir «¿Aún no tienes CoDi?» y tocar el enlace del sitio de CoDi con el dedo.
**Reversa:** redesplegar `753b22a`.
