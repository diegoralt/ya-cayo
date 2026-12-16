// Money copy that must survive any redesign: the screenshot rule, "don't ask for another payment" and the simulation labels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const cashier = read('cashier.html'), pay = read('pay.html');

test('screenshot is not a payment, on both screens', () => {
  for (const html of [cashier, pay]) assert.match(html, /captura de pantalla no cuenta como pago/i);
});
test('cashier tells not to ask for another payment on incidents', () => assert.match(cashier, /no pidas otro pago/i));
test('payer shows holder, amount and the three states', () => {
  for (const re of [/Vas a pagar/, /Vence en/, /pagado|Pago recibido|Ya cayó/i, /venci/i]) assert.match(pay, re);
});
// The $0.01 test charge is labelled in the video and the instructions, not in the UI (15-dic).
test('no test or provider wording reaches the user', () => {
  for (const html of [cashier, pay]) assert.doesNotMatch(html, /Probar QR|modo de prueba|OpenRouter|Google|Voz en Chrome|QR de CoDi cobra/i);
});
