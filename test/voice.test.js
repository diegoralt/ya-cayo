import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent, spokenTotal } from '../public/voice.js';

const k = (t, s) => parseIntent(t, s).kind;

test('spokenTotal: pesos, singular, centavos', () => {
  assert.equal(spokenTotal(7500), 'Son 75 pesos');
  assert.equal(spokenTotal(100), 'Es 1 peso');
  assert.equal(spokenTotal(7550), 'Son 75 pesos con 50 centavos');
  assert.equal(spokenTotal(5), 'Son 5 centavos');
});

test('order step: text passes through (capped), cancel and noise are told apart', () => {
  assert.deepEqual(parseIntent('  dos panes y un café ', 'order'), { kind: 'text', text: 'dos panes y un café' });
  assert.equal(parseIntent('x'.repeat(500), 'order').text.length, 300);
  assert.equal(k('cancela', 'order'), 'cancel');
  assert.equal(k('', 'order'), 'noise');
  assert.equal(k('...', 'order'), 'noise');
  assert.equal(k(undefined, 'order'), 'noise');
});

test('method step: CoDi/QR vs other, ambiguity and no never guess', () => {
  assert.equal(parseIntent('con CoDi', 'method').method, 'codi');
  assert.equal(parseIntent('QR por favor', 'method').method, 'codi');
  assert.equal(parseIntent('en efectivo', 'method').method, 'other');
  assert.equal(parseIntent('con tarjeta de débito', 'method').method, 'other');
  assert.equal(k('codi o efectivo', 'method'), 'unknown');
  assert.equal(k('no sé', 'method'), 'cancel');
  assert.equal(k('mmm', 'method'), 'unknown');
});

test('confirm step: only an explicit phrase confirms; «sí» alone, noise and any «no» do not', () => {
  for (const t of ['sí, cobra', 'Si cobra', 'sí cóbralo', 'confirmo', 'confirmado', 'sí confirmo']) assert.equal(k(t, 'confirm'), 'confirm', t);
  for (const t of ['sí', 'ok', 'dale', 'cobra', 'cuánto es', 'quiero saber si confirmo', 'tal vez confirmo luego', '¿sí cobra comisión?']) assert.equal(k(t, 'confirm'), 'unknown', t);
  for (const t of ['no', 'no cobres', 'no confirmo', 'cancela', 'espera', 'sí, no cobra']) assert.equal(k(t, 'confirm'), 'cancel', t);
  assert.equal(k('', 'confirm'), 'noise');
});

test('nothing confirms outside the confirm step', () => {
  for (const s of ['order', 'method', 'other']) assert.notEqual(k('sí, cobra', s), 'confirm', s);
});
