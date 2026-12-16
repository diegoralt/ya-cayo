import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent, splitEdits, spokenTotal, parseCatalogCommand, catalogStep, catalogLines, CAT_PREFIX } from '../public/voice.js';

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
  for (const t of ['sí, cobra', 'Si cobra', 'sí cóbralo', 'confirmo', 'confirmado', 'sí confirmo', 'cobra', 'Cóbralo', 'cóbrale', 'cobrar', 'confirma', 'sí cobra']) assert.equal(k(t, 'confirm'), 'confirm', t);
  for (const t of ['sí', 'ok', 'dale', 'va', 'claro', 'aja', 'ya cobra', 'voy a cobrar', 'cobra y quita el pan', 'cuánto es', 'quiero saber si confirmo', 'tal vez confirmo luego', '¿sí cobra comisión?']) assert.equal(k(t, 'confirm'), 'unknown', t);
  for (const t of ['no', 'no cobres', 'no cobra', 'no cobrar', 'no confirmo', 'cancela', 'espera', 'sí, no cobra']) assert.equal(k(t, 'confirm'), 'cancel', t);
  assert.equal(k('', 'confirm'), 'noise');
});

test('save step: only the explicit phrase saves', () => {
  for (const t of ['guarda los cambios', 'Sí, guarda los cambios.', 'guardar cambios']) assert.equal(k(t, 'save'), 'save', t);
  assert.equal(k('guarda los cambios por favor', 'save'), 'save');
  for (const t of ['sí', 'guarda', 'confirmo']) assert.equal(k(t, 'save'), 'unknown', t);
  for (const t of ['ya no vendo jugo', 'agrega pan para llevar a 20', 'guarda los cambios y quita el jugo']) assert.equal(k(t, 'save'), 'text', t);
  assert.equal(k('no guarda los cambios', 'save'), 'cancel');
});

test('nothing confirms outside the confirm step', () => {
  for (const s of ['order', 'method', 'other']) assert.notEqual(k('sí, cobra', s), 'confirm', s);
});

test('edit and next steps: removal only at the start, a method only when nothing else was said', () => {
  assert.deepEqual(parseIntent('Quítale un café', 'edit'), { kind: 'remove', text: 'un cafe' });
  assert.deepEqual(parseIntent('ya no quiere el pan', 'edit'), { kind: 'remove', text: 'el pan' });
  for (const s of ['un pan y quita el café', 'saca el café', 'quita el pan y quita el café', 'dos cafés']) assert.equal(k(s, 'edit'), 'add', s);
  for (const s of ['no', 'No, gracias', 'nada más', 'es todo', 'es todo, gracias', 'ya es todo', 'listo']) assert.equal(k(s, 'next'), 'done', s);
  assert.equal(parseIntent('en efectivo', 'next').method, 'cash');
  assert.equal(parseIntent('con tarjeta de débito', 'next').method, 'card');
  assert.equal(parseIntent('por código QR', 'next').method, 'codi');
  for (const s of ['no quiere el pan', 'no, quita el pan', 'saca el café', 'codi o efectivo']) assert.equal(k(s, 'next'), 'mixed', s);
  for (const s of ['agrega un pan', 'Agrégame un pan', 'y dame un pan']) assert.deepEqual(parseIntent(s, 'edit'), { kind: 'add', text: 'un pan' }, s);
  assert.deepEqual(parseIntent('quita un pan', 'next'), { kind: 'text', text: 'quita un pan' });
  assert.equal(k('un café para llevar', 'next'), 'text');
  assert.equal(k('cancela', 'next'), 'cancel');
});

test('a method with an order beside it keeps the order (it used to be dropped without a word)', () => {
  assert.deepEqual(parseIntent('codi y un pan', 'method'), { kind: 'method', method: 'codi', text: 'un pan' });
  assert.deepEqual(parseIntent('dos cafés y en CoDi', 'next'), { kind: 'method', method: 'codi', text: 'dos cafés' });
  assert.deepEqual(parseIntent('un pan y en efectivo', 'next'), { kind: 'method', method: 'cash', text: 'un pan' });
  assert.deepEqual(parseIntent('un café con leche y pago con transferencia', 'next'), { kind: 'method', method: 'transfer', text: 'un café con leche' });
  // Only filler around the method is still just the method; two methods or a removal stay doubtful.
  for (const s of ['eh con CoDi por favor', 'QR por favor', 'pues en efectivo', 'quiero pagar con CoDi', 'sería en efectivo', 'mejor por transferencia', 'cóbrame con QR', 'con una transferencia', 'por transferencia bancaria', 'te pago en efectivo', 'va a ser en efectivo', 'con CoDi está bien']) assert.deepEqual(parseIntent(s, 'method').text, undefined, s);
  assert.deepEqual(parseIntent('una coca por transferencia bancaria', 'next'), { kind: 'method', method: 'transfer', text: 'una coca' });
  for (const [step, said] of [['next', 'un té, pago en efectivo'], ['method', 'un té, pago en efectivo']]) assert.deepEqual(parseIntent(said, step), { kind: 'method', method: 'cash', text: 'un té,' }, said); // the product keeps its «té»
  assert.deepEqual(parseIntent('pues te pago en efectivo', 'method'), { kind: 'method', method: 'cash' });
  for (const said of ['te lo pago en efectivo', 'te la pago en efectivo']) assert.deepEqual(parseIntent(said, 'method'), { kind: 'method', method: 'cash' }, said);
  assert.deepEqual(parseIntent('un pan, te pago en efectivo', 'next'), { kind: 'method', method: 'cash', text: 'un pan,' }); // Codex, PR #44
  for (const step of ['next', 'method']) assert.deepEqual(parseIntent('el té, pago en efectivo', step), { kind: 'method', method: 'cash', text: 'el té,' }, step);
  assert.deepEqual(parseIntent('dos tés en efectivo', 'next'), { kind: 'method', method: 'cash', text: 'dos tés' });
  assert.deepEqual(parseIntent('un té en efectivo', 'next'), { kind: 'method', method: 'cash', text: 'un té' });
  assert.equal(parseIntent('codi o efectivo', 'next').kind, 'mixed');
  assert.equal(parseIntent('codi y quita el pan', 'next').kind, 'mixed');
  assert.equal(parseIntent('codi y no quiero pan', 'method').kind, 'cancel');
  assert.equal(parseIntent('un pan ' + 'grande '.repeat(50) + 'y codi', 'next').kind, 'long');
});

test('catalog by voice: all or nothing, never a plausible wrong price', () => {
  const rows = [{ name: 'Café' }, { name: 'Café frío' }, { name: 'Jugo' }, { name: 'Coca 600' }];
  const run = (s) => parseCatalogCommand(s, rows);
  assert.deepEqual(run('sube el café a 28 agrega té a treinta y cinco y quita el jugo').changes,
    [{ index: 0, priceCents: 2800 }, { name: 'Té', priceCents: 3500 }, { index: 2, remove: true }]);
  assert.deepEqual(run('Pon la Coca 600 a 25.').changes, [{ index: 3, priceCents: 2500 }]);
  assert.deepEqual(run('cambia los jugos a $28.50').changes, [{ index: 2, priceCents: 2850 }]);
  assert.deepEqual(run('baja el café frío a 28 pesos con 50 centavos').changes, [{ index: 1, priceCents: 2850 }]);
  assert.equal(run('sube el café a quinientos').changes[0].priceCents, 50000);
  assert.deepEqual(run('agrega pan de muerto a mil').changes, [{ name: 'Pan de muerto', priceCents: 100000 }]);
  assert.deepEqual(run('Sube el precio del café a 20').changes, [{ index: 0, priceCents: 2000 }]);
  for (const s of ['elimina el jugo del inventario', 'quita el jugo del menú']) assert.deepEqual(run(s).changes, [{ index: 2, remove: true }], s);
  assert.deepEqual(run('agrega té al menú a 20').changes, [{ name: 'Té', priceCents: 2000 }]);
  for (const s of ['quita el precio del jugo', 'sube el café a 28 50', 'sube el café a 1,000', 'sube el café a 1001', 'sube el café a 0', 'sube el café a 28 con 150',
    'sube el frío a 20', 'agrega jugo a 20', 'sube el té a 20', 'sube el café a 28 y el jugo a 20', 'el café a 28', 'quita',
    'sube el café a 28 quita la torta']) assert.match(run(s).error, /^No cambié nada/, s);
});

const voiceHelpers = (html) => html.slice(html.indexOf('// Best installed Spanish voice'), html.indexOf('function speak(txt)'));

test('voice choice: es-MX first, then natural names; an empty or non-Spanish list keeps the default', async () => {
  const { readFileSync } = await import('node:fs');
  const vm = (await import('node:vm')).default;
  let voices = [];
  const ctx = vm.createContext({ speechSynthesis: { getVoices: () => voices }, SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } } });
  vm.runInContext(voiceHelpers(readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8')), ctx);
  const chosen = () => vm.runInContext('pickVoice()?.name', ctx);
  assert.equal(chosen(), undefined);
  voices = [{ name: 'Samantha', lang: 'en-US' }];
  assert.equal(chosen(), undefined);
  voices = [{ name: 'Google español', lang: 'es-ES' }, { name: 'Basic', lang: 'es_MX', localService: true }];
  assert.equal(chosen(), 'Basic');
  voices.push({ name: 'Paulina (Enhanced)', lang: 'es-MX', localService: true });
  assert.equal(chosen(), 'Paulina (Enhanced)');
});

// The page's own voice flow in a sandbox: a synthesis that never speaks must not reach a charge (Codex, PR #19).
test('voice flow: if the total or the question cannot be spoken, nothing is charged', async () => {
  const { readFileSync } = await import('node:fs');
  const vm = (await import('node:vm')).default;
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = voiceHelpers(html) + html.slice(html.indexOf('let recog = null'), html.indexOf('if (SR && '));
  const run = async (speaks, heard = ['un café', 'CoDi', 'sí cobra'], perItem = 0, voices = []) => {
    const used = [], said = [], charges = [], proposed = [], totals = [];
    const els = {}, $ = (id) => (els[id] ??= { textContent: '', hidden: false, dataset: {} });
    const ctx = vm.createContext({
      $, creationAnnouncement: () => 'Resultado comprobado por la prueba.', parseIntent, spokenTotal, setTimeout, clearTimeout, Date, CAT_PREFIX, catSay: () => '', catClose: async () => {}, catSaving: false,
      SR: class { start() { const t = heard.shift() ?? ''; setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: t }], { isFinal: true })] }); this.onend(); }); } abort() {} },
      SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
      speechSynthesis: { cancel() {}, getVoices: () => voices, speak(u) { said.push(u.text); used.push(u.voice?.name); const fine = typeof speaks === 'function' ? speaks(u) : speaks; setTimeout(() => (fine ? u.onend() : u.onerror({ error: 'synthesis-failed' }))); } },
      proposeText: async (t) => { proposed.push(t); ctx.cart += /^dos /.test(t) ? 2 : 1; ctx.pending = /pastel/.test(t) ? { title: 'No agregué nada', doubts: ['no reconocí: un pastel'] } : null; ctx.ver++; return { lines: [{ id: 'cafe', qty: 1 }], incomplete: false, doubts: [] }; },
      listCents: () => (perItem ? perItem * ctx.cart : 3000), create: async (m) => { charges.push(m); totals.push(ctx.cart); },
    });
    vm.runInContext('var cart = 0, ver = 0, blocked = false, pending = null, chargeMode = "test";' + code + ';globalThis.flow = voiceFlow;', ctx);
    let error = null;
    try { await ctx.flow(); } catch (e) { error = e.message; }
    return { said, used, charges, error, proposed, totals, next: () => vm.runInContext('utter("x").voice', ctx) };
  };
  const ok = await run(true);
  assert.deepEqual(ok.charges, ['codi']); // the control: with speech, the same script charges
  const mute = await run(false);
  assert.deepEqual(mute.charges, []);
  assert.match(mute.error, /No se cobró nada/);
  assert.equal(mute.said.length, 1); // it stopped at the first prompt it could not speak
  // The chosen voice fails after good readings, at the confirmation question: no charge, and the default voice comes back.
  const bad = await run((u) => !/confirmo/.test(u.text), ['un café', 'CoDi', 'sí cobra'], 0, [{ name: 'Google español', lang: 'es-MX' }]);
  assert.deepEqual([bad.charges, bad.used[0], bad.next()], [[], 'Google español', undefined]);
  // Dictation over 300 characters: asked again shorter, never cut and sent (Codex, PR #19).
  const long = 'un café ' + 'por favor '.repeat(29) + 'y una pizza';
  const tooLong = await run(true, [long, long]);
  assert.deepEqual([tooLong.charges, tooLong.proposed], [[], []]);
  assert.deepEqual(tooLong.said.slice(1), ['El pedido es muy largo. Dilo más corto.', 'El pedido es muy largo. Escríbelo con el teclado.']);
  const shorter = await run(true, [long, 'un café', 'CoDi', 'sí cobra']);
  assert.deepEqual([shorter.charges, shorter.proposed], [['codi'], ['un café']]);
  const cash = await run(true, ['un café', 'efectivo', 'confirmo']);
  assert.deepEqual(cash.charges, ['cash']);
  assert.ok(cash.said.includes('Para el registro en efectivo, di: confirmo o cobra.'));
  // Card is not offered: asked once more, and nothing is charged unless another method is named.
  const card = await run(true, ['un café', 'tarjeta', 'tarjeta', 'confirmo']);
  assert.deepEqual(card.charges, []);
  assert.match(card.said.join(' '), /Todavía no está disponible el cobro con tarjeta/);
  assert.deepEqual((await run(true, ['un café', 'tarjeta', 'transferencia', 'confirmo'])).charges, ['transfer']);
  // «¿Algo más o cómo paga?»: adds, takes out, and the confirmation still charges once.
  const more = await run(true, ['un café', 'un pan', 'quita un pan', 'no', 'efectivo', 'confirmo']);
  assert.deepEqual([more.proposed, more.charges], [['un café', 'un pan', 'quita un pan'], ['cash']]);
  // A doubtful addition never reaches the method; a method with extra words charges nothing.
  assert.deepEqual((await run(true, ['un café', 'un pastel', 'efectivo', 'confirmo'])).charges, []);
  assert.deepEqual((await run(true, ['un café', 'un pan y en efectivo', 'cancela'])).charges, []);
  // «CoDi y un pan» at the method step: the bread is added, the NEW total is read, and one charge follows the confirmation.
  const joint = await run(true, ['un café', 'un pan', 'no', 'CoDi y un pan', 'confirmo'], 2500);
  assert.deepEqual([joint.proposed, joint.charges], [['un café', 'un pan', 'un pan'], ['codi']]);
  assert.match(joint.said.at(-2), /^Son 75 pesos\. .*Para cobrar con CoDi, di: confirmo o cobra\.$/);
  const nextStep = await run(true, ['un café', 'dos cafés y en efectivo', 'confirmo'], 2500);
  assert.deepEqual([nextStep.proposed, nextStep.charges, nextStep.totals], [['un café', 'dos cafés'], ['cash'], [3]]); // 1 + 2 items, one charge
  assert.match(nextStep.said.at(-2), /^Son 75 pesos\. Para el registro en efectivo, di: confirmo o cobra\.$/);
  // Card is asked again and the answer brings an order: it is added and the new total read (Codex, pre-push review).
  const viaCard = await run(true, ['un café', 'tarjeta', 'CoDi y un pan', 'confirmo'], 2500);
  assert.deepEqual([viaCard.proposed, viaCard.charges, viaCard.totals], [['un café', 'un pan'], ['codi'], [2]]);
  assert.match(viaCard.said.at(-2), /^Son 50 pesos/);
  // A phrase that is not the confirmation after the added order charges nothing.
  assert.deepEqual((await run(true, ['un café', 'CoDi y un pan', 'sí'], 2500)).charges, []);
  // Doubts on the part beside the method: nothing is charged.
  assert.deepEqual((await run(true, ['un café', 'CoDi y un pastel', 'confirmo'], 2500)).charges, []);
});

test('save step: repeats still save; a near miss is asked again instead of being read as a change', () => {
  for (const s of ['guarda los cambios guarda los cambios', 'Guardar el cambio.', 'ok guarda cambios']) assert.equal(parseIntent(s, 'save').kind, 'save', s);
  for (const s of ['guarda los campos', 'los cambios', 'sí']) assert.equal(parseIntent(s, 'save').kind, 'unknown', s);
  assert.equal(parseIntent('no guardes los cambios', 'save').kind, 'cancel');
  assert.equal(parseIntent('sube el café a 30', 'save').kind, 'text');
});

test('splitEdits: one phrase that takes out and adds is applied in parts, in either order', () => {
  const parts = (s) => splitEdits(s).map((p) => { const i = parseIntent(p, 'edit'); return `${i.kind}:${i.text}`; });
  assert.deepEqual(parts('Quita un café y agrega un pan'), ['remove:un cafe', 'add:un pan']);
  assert.deepEqual(parts('agregar un pan, quitar un café'), ['add:un pan,', 'remove:un cafe']);
  assert.deepEqual(parts('quítale un café y ponle un jugo'), ['remove:un cafe', 'add:un jugo']);
  assert.equal(splitEdits('quita un café y un pan').length, 1);
  assert.equal(splitEdits('un café sin azúcar').length, 1);
  assert.equal(splitEdits('agrega a agrega b agrega c agrega d agrega e'), null);
  assert.equal(parseIntent('agrega un pan y quita un café', 'next').kind, 'text');
  assert.equal(parseIntent('un pan y quita un café', 'next').kind, 'mixed');
});

// H6: catalog changes dictated in Cobrar («en productos…») edit a draft; nothing is saved here.
test('catalogStep: add, price and remove edit a copy of the draft; the saved list is never touched', () => {
  const saved = [{ id: 'cafe', name: 'Café', priceCents: 3000 }, { id: 'pan', name: 'Pan', priceCents: 1500 }];
  assert.ok(CAT_PREFIX.test('En productos sube el café a 35') && CAT_PREFIX.test('en el catálogo quita el pan') && !CAT_PREFIX.test('un café en productos'));
  const up = catalogStep(saved, 'en productos sube el café a 35');
  assert.deepEqual(up.draft, [{ id: 'cafe', name: 'Café', priceCents: 3500 }, { id: 'pan', name: 'Pan', priceCents: 1500 }]);
  assert.equal(saved[0].priceCents, 3000);
  const added = catalogStep(up.draft, 'en productos agrega pastel a 40');
  assert.deepEqual(added.draft.at(-1), { name: 'Pastel', priceCents: 4000 });
  const gone = catalogStep(added.draft, 'en productos quita el pan');
  assert.deepEqual(gone.draft.map((i) => i.name), ['Café', 'Pastel']);
  assert.match(catalogStep(saved, 'en productos baila el café').error, /No cambié nada/);
  assert.equal(catalogStep(saved, 'en productos quita el jugo').draft, undefined);
});
test('catalogLines: the whole difference with the saved list, in speakable words', () => {
  const saved = [{ id: 'cafe', name: 'Café', priceCents: 3000 }, { id: 'pan', name: 'Pan', priceCents: 1500 }];
  assert.deepEqual(catalogLines(saved, saved), []);
  const draft = [{ id: 'cafe', name: 'Café', priceCents: 3500 }, { name: 'Pastel', priceCents: 4000 }];
  assert.deepEqual(catalogLines(saved, draft), ['Café de 30 pesos a 35 pesos', 'nuevo: Pastel, 40 pesos', 'se quita Pan']);
  // Codex, PR #49: after a conflict the draft would undo a rename made elsewhere; the summary says so.
  assert.deepEqual(catalogLines([{ id: 'pan', name: 'Pan dulce', priceCents: 1500 }], [{ id: 'pan', name: 'Pan', priceCents: 1500 }]), ['Pan dulce ahora se llama Pan']);
});
