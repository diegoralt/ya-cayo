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
test('simulation labels stay', () => {
  assert.match(cashier, /Por reglas, sin IA/);
  assert.match(cashier, /Total de la cuenta \(ilustrativo\)/);
});
