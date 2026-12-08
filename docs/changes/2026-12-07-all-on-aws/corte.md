# El corte (7-dic-2026)

| Paso de la compuerta | Resultado |
|---|---|
| 1. Certificado y DNS | Certificado `*.drkingsia.com`: el registro CAA que añade Vercel en `pey` impedía emitir el del subdominio. |
| 3. Ensayo y drenaje previo | Omitido por decisión de Diego. |
| 4. `REVOKE INSERT` y `drain.sql` 0/0/0 | Diego confirma que corrió la consulta; la salida no quedó registrada. La pausa de H5 la repite y cierra la emisión en Vercel. |
| 5. CNAME a AWS | Hecho. Con el proxy de Cloudflare activo, el primer pago (orden 10) se confirmó solo por polling; el webhook no llegó. |
| PIN nuevo en `/yacayo/pin` | Actualizado (confirmado por Diego). |
| 6. Humo y barrido de secretos | Sin hallazgos sobre `https://pey.drkingsia.com`. |
| 7. Pago real de $0.01 | Orden 11, DNS sin proxy: webhook procesado (`EVENT#msg_c51ef314…`). Entregada (comprobado en DynamoDB, solo lectura). |

## Retiro (H5, 7-dic-2026)
`drain.sql` dio 0/0/0 (salida reportada por Diego). Vercel quedó pausado y desconectado de GitHub, y Supabase pausado; ninguno se eliminó. Humo sobre `https://pey.drkingsia.com` en verde después.
