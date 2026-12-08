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

test('order step: text passes through (over the cap: «long»), cancel and noise are told apart', () => {
  assert.deepEqual(parseIntent('  dos panes y un café ', 'order'), { kind: 'text', text: 'dos panes y un café' });
  // Over the cap it is rejected, never cut: a cut could drop «y una pizza» and look complete (Codex, PR #19).
  assert.deepEqual(parseIntent('un café ' + 'por favor '.repeat(29) + 'y una pizza', 'order'), { kind: 'long' });
  assert.equal(parseIntent('x'.repeat(300), 'order').text.length, 300);
  assert.equal(k('cancela', 'order'), 'cancel');
  assert.equal(k('', 'order'), 'noise');
  assert.equal(k('...', 'order'), 'noise');
  assert.equal(k(undefined, 'order'), 'noise');
});

test('method step: CoDi/QR vs other, ambiguity and no never guess', () => {
  assert.equal(parseIntent('con CoDi', 'method').method, 'codi');
  assert.equal(parseIntent('QR por favor', 'method').method, 'codi');
  assert.equal(parseIntent('en efectivo', 'method').method, 'cash');
  assert.equal(parseIntent('por transferencia', 'method').method, 'transfer');
  assert.equal(parseIntent('con tarjeta de débito', 'method').method, 'card');
  assert.equal(k('otro', 'method'), 'unknown');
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

// The page's own voice flow in a sandbox: a synthesis that never speaks must not reach a charge (Codex, PR #19).
test('voice flow: if the total or the question cannot be spoken, nothing is charged', async () => {
  const { readFileSync } = await import('node:fs');
  const vm = (await import('node:vm')).default;
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('let recog = null'), html.indexOf('if (SR && '));
  const run = async (speaks, heard = ['un café', 'CoDi', 'sí cobra']) => {
    const said = [], charges = [], proposed = [];
    const els = {}, $ = (id) => (els[id] ??= { textContent: '', hidden: false });
    const ctx = vm.createContext({
      $, parseIntent, spokenTotal, setTimeout, clearTimeout, Date,
      SR: class { start() { const t = heard.shift() ?? ''; setTimeout(() => { this.onresult?.({ results: [[{ transcript: t }]] }); this.onend(); }); } abort() {} },
      SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
      speechSynthesis: { cancel() {}, speak(u) { said.push(u.text); setTimeout(() => (speaks ? u.onend() : u.onerror({ error: 'synthesis-failed' }))); } },
      proposeText: async (t) => (proposed.push(t), { lines: [{ id: 'cafe', qty: 1 }], incomplete: false, doubts: [] }),
      listCents: () => 3000, create: async (m) => { charges.push(m); }, ver: 0, blocked: false, chargeMode: 'test',
    });
    vm.runInContext('var ver = 0, blocked = false, chargeMode = "test";' + code + ';globalThis.flow = voiceFlow;', ctx);
    let error = null;
    try { await ctx.flow(); } catch (e) { error = e.message; }
    return { said, charges, error, proposed };
  };
  const ok = await run(true);
  assert.deepEqual(ok.charges, ['codi']); // the control: with speech, the same script charges
  const mute = await run(false);
  assert.deepEqual(mute.charges, []);
  assert.match(mute.error, /No se cobró nada/);
  assert.equal(mute.said.length, 1); // it stopped at the first prompt it could not speak
  // Dictation over 300 characters: asked again shorter, never cut and sent (Codex, PR #19).
  const long = 'un café ' + 'por favor '.repeat(29) + 'y una pizza';
  const tooLong = await run(true, [long, long]);
  assert.deepEqual([tooLong.charges, tooLong.proposed], [[], []]);
  assert.deepEqual(tooLong.said.slice(1), ['El pedido es muy largo. Dilo más corto.', 'El pedido es muy largo. Escríbelo con el teclado.']);
  const shorter = await run(true, [long, 'un café', 'CoDi', 'sí cobra']);
  assert.deepEqual([shorter.charges, shorter.proposed], [['codi'], ['un café']]);
  const cash = await run(true, ['un café', 'efectivo', 'confirmo']);
  assert.deepEqual(cash.charges, ['cash']);
  assert.ok(cash.said.includes('¿Confirmo el registro en efectivo?'));
  // Card is not offered: asked once more, and nothing is charged unless another method is named.
  const card = await run(true, ['un café', 'tarjeta', 'tarjeta', 'confirmo']);
  assert.deepEqual(card.charges, []);
  assert.match(card.said.join(' '), /Todavía no está disponible el cobro con tarjeta/);
  assert.deepEqual((await run(true, ['un café', 'tarjeta', 'transferencia', 'confirmo'])).charges, ['transfer']);
});
