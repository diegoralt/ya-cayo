# Verificación de cierre · fase 2

Implementó: Claude · Revisó: Codex
Modelo: GPT-6 (Codex) · Esfuerzo: medium
Fecha: 2026-12-08
Hash revisado: 453f7846c969e7250e22475050746f0111b4e2f6
esfuerzo: medium · P0/P1/P2: 0/0/0

Hash calculado con `git hash-object candidate-plan.md`: coincide. Alcance: solo `review-plan-codex.md` y `candidate-plan.md`; cierre del diseño, implementación y pruebas NO VERIFICADAS. Referencias relativas a esta carpeta.

- P1 · Cerrado: la vuelta atrás conserva `manual_method`, clasifica el pago posterior como `extra` sin pasar a pagada y oculta el QR; exige una base de retorno con esa prueba y prohíbe volver a `main` a secas (`candidate-plan.md:88`, `candidate-plan.md:92`).
- P2 · Cerrado: `catalogVersion` detecta cambios de precio aunque conserven la suma, después de recuperar una venta ya creada; incluye ambos casos en las pruebas previstas (`candidate-plan.md:24`, `candidate-plan.md:75`).
- P2 · Cerrado: las coincidencias solapadas cuentan solo el nombre más largo, evitando duplicar «Café» y «Café frío»; incluye la prueba de nombres solapados (`candidate-plan.md:14`, `candidate-plan.md:74`).
