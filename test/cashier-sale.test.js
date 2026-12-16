import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as voice from '../public/voice.js';

// The page's whole script over a fake DOM and server: the cart keeps its sale id across a failure, a reload and a method change.
test('cashier.html: one sale id per cart, and a changed catalog is reviewed before charging', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {} });
  const store = { token: '1' }, sent = [];
  let version = 0, next = null;
  const fetch = async (url, init) => {
    const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
    if (init.method === 'POST') { sent.push(JSON.parse(init.body)); return reply(...next); }
    if (url === '/api/catalog') return reply(200, { version, chargeMode: 'test', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] });
    return reply(200, url === '/api/orders' ? [] : { fee: 0, codiAcceptance: {} });
  };
  const boot = async () => {
    const els = {}, $ = (id) => (els[id] ??= el());
    vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    }));
    await new Promise((r) => setTimeout(r, 20));
    return $;
  };
  let $ = await boot();
  $('menu').children[0].onclick();
  next = [502, { error: 'caído' }];
  await $('efectivo').onclick();
  $ = await boot(); // reload
  await $('cobrar').onclick();
  assert.equal(sent[1].attempt, sent[0].attempt);
  assert.deepEqual([sent[1].method, sent[1].lines], ['codi', [{ id: 'cafe', qty: 1 }]]);
  // «quita un café»: the verb stays in the page, the server names the product, the account goes down; the box is emptied.
  $('menu').children[0].onclick(); // the cart already holds one café: now two
  $('agtxt').value = 'quita un café';
  next = [200, { lines: [{ id: 'cafe', qty: 1 }], incomplete: false, doubts: [], notice: 'por reglas, sin IA' }];
  await $('agtxt').onkeydown({ key: 'Enter' });
  assert.deepEqual([sent.at(-1), $('agtxt').value], [{ text: 'un cafe' }, '']);
  next = [502, { error: 'caído' }];
  await $('cobrar').onclick();
  assert.deepEqual(sent.at(-1).lines, [{ id: 'cafe', qty: 1 }]);
  version = 1;
  next = [409, { error: 'cambió', code: 'catalog_changed' }];
  await $('transferencia').onclick();
  assert.equal($('transferencia').disabled, true);
  next = [201, { recorded: true, method: 'cash' }];
  $ = await boot();
  assert.equal($('efectivo').disabled, true); // the doubt survives a reload too
});

// The whole page, the real flow and the real ticket: «CoDi y un pan» adds the bread, the new total is read, and exactly one POST
// /orders carries the right lines and method. Only the browser (voice, DOM) and the server are fakes (Codex, pre-push review).
test('cashier.html: the voice flow charges once, with the lines and method said, and not at all if the ticket changes while it is read', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const timer = (f, ms) => { const t = setTimeout(f, ms); if (ms > 1000) t.unref(); return t; };
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  let serverVersion = 0, getFails = false, agentHold = null;
  let putReply = async () => ({ ok: true, status: 200, json: async () => ({ version: 1 }) });
  const run = async (heard, onSpeak = () => {}) => {
    const orders = [], puts = [], said = [], store = { token: '1' }, els = {}, $ = (id) => (els[id] ??= el());
    const agent = (text) => ({ lines: [...(/pan/.test(text) ? [{ id: 'pan', qty: 1 }] : []), ...(/(?<![a-zé])t[eé]s?(?![a-zé])/.test(text.replace(/\bte (?:lo |la )?pago\b/, '')) ? [{ id: 'te', qty: 1 }] : []), ...(/caf/.test(text) ? [{ id: 'cafe', qty: /dos/.test(text) ? 2 : 1 }] : [])], incomplete: false, doubts: [], notice: 'por reglas, sin IA' });
    const fetch = async (url, init = {}) => {
      const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
      if (init.method === 'PUT') { puts.push(JSON.parse(init.body)); return putReply(); }
      if (init.method === 'POST') {
        const body = JSON.parse(init.body);
        if (url === '/api/agent') { await agentHold; return reply(200, agent(body.text)); }
        orders.push(body); return reply(201, { id: 'o1', recorded: body.method !== 'codi', method: body.method });
      }
      if (url === '/api/catalog') return getFails ? reply(502, { error: 'sin red' }) : reply(200, { version: serverVersion, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }, { id: 'pan', name: 'Pan', plural: 'Panes', priceCents: 1500 }, { id: 'te', name: 'Té', plural: 'Tés', priceCents: 2000 }] });
      return reply(200, url === '/api/orders' ? [] : { fee: 0, codiAcceptance: {} });
    };
    const window = {
      SpeechRecognition: class { start() { const t = heard.shift() ?? ''; timer(() => { this.onresult?.({ results: [Object.assign([{ transcript: t }], { isFinal: true })] }); this.onend(); }, 0); } abort() {} },
      speechSynthesis: { cancel() {}, speak(u) { said.push(u.text); onSpeak(u.text, $); timer(() => u.onend?.(), 0); } },
    };
    vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window, setInterval() {}, setTimeout: timer, clearTimeout, Date,
      SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }, speechSynthesis: window.speechSynthesis, document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    }));
    await new Promise((r) => setTimeout(r, 30));
    await $('mic').onclick();
    return { orders, said, puts, $ };
  };
  // H6: «en productos…» only prepares changes; nothing is saved until the sale is closed and the cashier taps «Guardar productos».
  const cat = await run(['en productos sube el café a 35', 'un café', 'en efectivo', 'confirmo']);
  assert.deepEqual(cat.orders.map((o) => o.lines), [[{ id: 'cafe', qty: 1 }]]);
  assert.equal(cat.puts.length, 0);
  assert.equal(cat.$('catPanel').hidden, false);
  assert.ok(cat.said.some((t) => /Café de 30 pesos a 35 pesos/.test(t)), cat.said.join(' | '));
  assert.ok(cat.said.at(-1).includes('Guardar productos'), cat.said.at(-1)); // read again after the sale, before anything is stored
  putReply = async () => ({ ok: false, status: 500, json: async () => ({ error: 'caído' }) });
  await cat.$('catSave').onclick();
  assert.equal(cat.$('catPanel').hidden, false); // a failure keeps the draft
  assert.match(cat.$('catalogNotice').textContent, /No pudimos confirmar/);
  assert.equal(cat.$('catalogNotice').hidden, false);
  let release; putReply = () => new Promise((r) => { release = () => r({ ok: true, status: 200, json: async () => ({ version: 1 }) }); });
  const saving = cat.$('catSave').onclick();
  cat.$('menu').children[0].onclick(); // a new order while saving does nothing
  assert.equal(cat.$('cobrar').hidden, true);
  release(); await saving;
  assert.deepEqual(cat.puts.at(-1), { version: 0, items: [{ id: 'cafe', name: 'Café', priceCents: 3500 }, { id: 'pan', name: 'Pan', priceCents: 1500 }, { id: 'te', name: 'Té', priceCents: 2000 }] });
  assert.equal(cat.$('catPanel').hidden, true);
  assert.equal(cat.$('catalogNotice').hidden, false);
  assert.match(cat.$('catalogNotice').textContent, /Productos guardados/);
  // Codex, pre-push review: a conflict keeps the draft and a second tap saves it against the new version; a failed re-read after
  // saving keeps the old list from selling until it works; closing with «Vaciar» reads the draft too.
  putReply = async () => ({ ok: false, status: 409, json: async () => ({ error: 'El catálogo cambió' }) });
  const clash = await run(['en productos sube el café a 35']);
  serverVersion = 1; await clash.$('catSave').onclick();
  assert.equal(clash.puts.at(-1).version, 0); assert.equal(clash.$('catPanel').hidden, false);
  putReply = async () => ({ ok: true, status: 200, json: async () => ({ version: 2 }) }); getFails = true;
  await clash.$('catSave').onclick();
  assert.equal(clash.puts.at(-1).version, 1);
  assert.equal(clash.$('catPanel').hidden, false); assert.equal(clash.$('catSave').textContent, 'Reintentar carga'); assert.match(clash.$('catalogNotice').textContent, /Productos guardados.*Falta cargar/);
  clash.$('menu').children[0].onclick(); assert.equal(clash.$('cobrar').hidden, true); // the old list does not sell
  clash.$('agtxt').value = 'un café'; await clash.$('agtxt').onkeydown({ key: 'Enter' }); assert.equal(clash.$('cobrar').hidden, true); // nor does a typed order (Codex, PR #49)
  getFails = false; await clash.$('catSave').onclick();
  assert.equal(clash.$('catPanel').hidden, true); serverVersion = 0;
  // Codex, PR #49: closing with CoDi (the charge is created before the panel is painted again) leaves «Guardar productos» enabled.
  const viaCodi = await run(['en productos sube el café a 35', 'un café', 'CoDi', 'confirmo']);
  assert.equal(viaCodi.orders[0].method, 'codi'); assert.equal(viaCodi.$('catSave').disabled, false);
  // Codex, PR #49 (round 3): a typed order already on its way when «Guardar productos» is tapped does not land in the sale.
  const flight = await run(['en productos sube el café a 35']);
  let free; agentHold = new Promise((r) => { free = r; });
  flight.$('agtxt').value = 'un café'; const proposal = flight.$('agtxt').onkeydown({ key: 'Enter' });
  putReply = async () => ({ ok: true, status: 200, json: async () => ({ version: 1 }) }); getFails = true;
  await flight.$('catSave').onclick(); free(); await proposal; getFails = false; agentHold = null;
  assert.equal(flight.$('cobrar').hidden, true); assert.equal(flight.$('catSave').textContent, 'Reintentar carga');
  const undone = await run(['en productos sube el café a 35', 'en productos deshaz', 'un café', 'en efectivo', 'confirmo']);
  assert.equal(undone.$('catPanel').hidden, true);
  assert.equal(undone.orders.length, 1);
  putReply = async () => ({ ok: true, status: 200, json: async () => ({ version: 1 }) });
  const joint = await run(['un café', 'CoDi y un pan', 'confirmo']);
  assert.deepEqual(joint.orders.map((o) => [o.method, o.lines]), [['codi', [{ id: 'cafe', qty: 1 }, { id: 'pan', qty: 1 }]]]);
  assert.ok(joint.said.some((t) => /^Son 45 pesos\. Para cobrar con CoDi, di: confirmo o cobra\.$/.test(t)), joint.said.join(' | '));
  // «te pago en efectivo» is a method, not a product («Té» would have been added): nothing is added and one cash charge follows.
  const pays = await run(['un café', 'no', 'te pago en efectivo', 'confirmo']);
  assert.deepEqual(pays.orders.map((o) => [o.method, o.lines]), [['cash', [{ id: 'cafe', qty: 1 }]]]);
  // Codex, PR #44: with «Té» on the menu, «te lo pago…» is still a method and «un té…» still a product.
  for (const said of ['te lo pago en efectivo', 'te pago en efectivo']) {
    const r = await run(['un café', 'no', said, 'confirmo']);
    assert.deepEqual(r.orders.map((o) => [o.method, o.lines]), [['cash', [{ id: 'cafe', qty: 1 }]]], said);
  }
  const afterOrder = await run(['un café', 'un pan, te pago en efectivo', 'confirmo']);
  assert.deepEqual(afterOrder.orders.map((o) => o.lines), [[{ id: 'cafe', qty: 1 }, { id: 'pan', qty: 1 }]]);
  const theTea = await run(['un café', 'el té, pago en efectivo', 'confirmo']);
  assert.deepEqual(theTea.orders.map((o) => o.lines), [[{ id: 'cafe', qty: 1 }, { id: 'te', qty: 1 }]]);
  const tea = await run(['un café', 'un té en efectivo', 'confirmo']);
  assert.deepEqual(tea.orders.map((o) => o.lines), [[{ id: 'cafe', qty: 1 }, { id: 'te', qty: 1 }]]);
  // Action verbs confirm (decided by Diego, 11-dic); assent alone never does.
  const withCobra = await run(['un café', 'CoDi y un pan', 'cóbralo']);
  assert.deepEqual(withCobra.orders.map((o) => o.method), ['codi']);
  for (const said of ['sí', 'dale', 'ok']) assert.equal((await run(['un café', 'CoDi', said])).orders.length, 0, said);
  const viaNext = await run(['un café', 'dos cafés y en efectivo', 'confirmo']);
  assert.deepEqual(viaNext.orders.map((o) => [o.method, o.lines]), [['cash', [{ id: 'cafe', qty: 3 }]]]);
  assert.ok(viaNext.said.some((t) => /^Son 90 pesos\. Para el registro en efectivo/.test(t)), viaNext.said.join(' | '));
  const viaCard = await run(['un café', 'tarjeta', 'CoDi y un pan', 'confirmo']);
  assert.deepEqual(viaCard.orders.map((o) => [o.method, o.lines]), [['codi', [{ id: 'cafe', qty: 1 }, { id: 'pan', qty: 1 }]]]);
  assert.equal((await run(['un café', 'CoDi y un pan', 'sí'])).orders.length, 0); // not the confirmation: nothing is charged
  // The ticket changes while the total is read out (a tap on a product): the confirmation no longer applies.
  const edited = await run(['un café', 'CoDi y un pan', 'confirmo'], (t, $) => { if (/Para cobrar con CoDi/.test(t)) $('menu').children[0].onclick(); });
  assert.equal(edited.orders.length, 0);
});

// H2: Cobrar shows one thing at a time. A live QR waits in «En espera» while the next sale is armed; tapping it brings it back.
test('cashier.html: the previous charge no longer dominates; «En espera» brings its QR back and arming a sale hides it again', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const now = Math.floor(Date.now() / 1000);
  const live = { id: 'a1', concept: 'Café', amount_cents: 3000, list_cents: 3000, status: 'pending', expires_at: now + 300, attempt: 'x', qr_image: 'AAAA' };
  const paid = { id: 'a0', concept: 'Pan', amount_cents: 1500, list_cents: 1500, status: 'paid', expires_at: now - 300, attempt: 'y' };
  const fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [paid, live] : {}) });
  const els = {}, $ = (id) => (els[id] ??= el());
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  }));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal($('detalle').hidden, true); // opening the page does not put an old charge on top
  assert.equal($('waiting-charges').hidden, false);
  assert.equal($('waiting-charges').children.length, 1); // only the live one waits, not the paid one
  assert.match($('waiting-charges').children[0].children[1].textContent, /^QR · 0[45]:\d\d$/);
  $('waiting-charges').children[0].onclick();
  assert.equal($('detalle').hidden, false);
  assert.equal($('resumen').textContent, '$30.00');
  assert.equal($('app').dataset.viewing, '1'); // the sale form gives way (on a phone) while a charge is on screen
  $('menu').children[0].onclick(); // a product: arming the next sale
  assert.equal($('detalle').hidden, true);
  $('waiting-charges').children[0].onclick(); // and the QR is one tap away, without touching the account
  assert.equal($('detalle').hidden, false);
});

// H2: the bottom bar carries the mic and «Cobrar $X con CoDi»; it follows the sale and gives way to a charge on screen.
test('cashier.html: the bottom bar shows the total to charge, and leaves while a charge is on screen', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [] : {}) });
  const els = {}, $ = (id) => (els[id] ??= el());
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  }));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal($('cobrar').hidden, true); // nothing to charge yet
  assert.equal($('agres').children.length, 0); // an empty sale adds no text of its own
  $('menu').children[0].onclick(); $('menu').children[0].onclick();
  assert.equal($('cobrar').hidden, false);
  assert.equal($('cobrar').textContent, 'Cobrar $60.00 con CoDi');
  assert.equal($('action-bar').hidden, false);
});

// H2, Codex in PR #45: several live charges at once, a proposal still on its way when a QR is opened, and a charge that leaves the list.
test('cashier.html: two live charges swap without writes and a third does not touch them; a stale proposal and a vanished charge do not strand the screen', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const now = Math.floor(Date.now() / 1000);
  const mk = (id, cents) => ({ id, concept: 'Café ' + id, amount_cents: cents, list_cents: cents, status: 'pending', expires_at: now + 300, attempt: 'x' + id, qr_image: 'AAAA' });
  const boot = async (orders, hold = {}) => {
    const writes = [], ticks = [], els = {}, $ = (id) => (els[id] ??= el());
    const fetch = async (url, init = {}) => {
      const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
      if (init.method) {
        writes.push([init.method, url]);
        if (url === '/api/agent') { await hold.agent; return reply(200, { lines: [{ id: 'cafe', qty: 1 }], incomplete: false, doubts: [], notice: 'por reglas, sin IA' }); }
        const o = mk('n' + writes.length, 3000); orders.push(o); return reply(201, o);
      }
      return reply(200, url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [...orders] : {});
    };
    vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval: (f) => ticks.push(f), document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
    }));
    await new Promise((r) => setTimeout(r, 30));
    return { $, writes, refresh: ticks[0] };
  };
  // Two live charges: swapping between them writes nothing; a third sale charges once and leaves both where they were.
  const orders = [mk('a1', 3000), mk('a2', 4500)];
  const { $, writes, refresh } = await boot(orders);
  assert.equal($('waiting-charges').children.length, 2);
  $('waiting-charges').children[1].onclick(); assert.equal($('resumen').textContent, '$45.00');
  $('waiting-charges').children[0].onclick(); assert.equal($('resumen').textContent, '$30.00');
  assert.deepEqual(writes, []);
  $('menu').children[0].onclick(); // arming a third sale
  await $('cobrar').onclick();
  assert.deepEqual(writes, [['POST', '/api/orders']]); // one POST, no cancel or re-create of the two that were waiting
  assert.deepEqual(orders.map((o) => o.id).slice(0, 2), ['a1', 'a2']);
  assert.equal($('waiting-charges').children.length, 3);
  assert.equal($('app').dataset.viewing, '1');
  // The charge on screen leaves the list (only the latest 20 are listed): the sale form comes back instead of an empty screen.
  orders.length = 0; await refresh();
  assert.equal($('app').dataset.viewing, '');
  // An AI proposal still on its way when a QR is opened no longer applies: it does not change the sale nor take the screen back.
  let release; const held = new Promise((r) => { release = r; });
  const t2 = await boot([mk('b1', 3000)], { agent: held });
  t2.$('agtxt').value = 'un café'; const proposing = t2.$('agtxt').onkeydown({ key: 'Enter' });
  t2.$('waiting-charges').children[0].onclick();
  release(); await proposing;
  assert.equal(t2.$('app').dataset.viewing, '1');
  assert.doesNotMatch(t2.$('menu').children[0].children[0].textContent, /1×/);
});

// Codex, PR #45 (round 2): charging by hand while the mic is listening stops it; nothing it hears afterwards touches the sale or the screen.
test('cashier.html: «Cobrar» pressed while the mic listens stops the recognition and leaves the QR on screen', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const orders = [], els = {}, $ = (id) => (els[id] ??= el()); let aborted = 0;
  const fetch = async (url, init = {}) => {
    const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
    if (init.method === 'POST') { const o = { id: 'o1', concept: 'Café', amount_cents: 3000, list_cents: 3000, status: 'pending', expires_at: Math.floor(Date.now() / 1000) + 300, attempt: 'x', qr_image: 'AAAA' }; orders.push(o); return reply(201, o); }
    return reply(200, url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [...orders] : {});
  };
  const window = {
    SpeechRecognition: class { start() {} abort() { aborted++; this.onend?.(); } }, // listens until told to stop
    speechSynthesis: { cancel() {}, speak(u) { setTimeout(() => u.onend?.(), 0); } },
  };
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window, setInterval() {}, setTimeout, clearTimeout, Date,
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }, speechSynthesis: window.speechSynthesis, document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  }));
  await new Promise((r) => setTimeout(r, 30));
  $('menu').children[0].onclick();
  const talking = $('mic').onclick(); await new Promise((r) => setTimeout(r, 20)); // «Escuchando»
  await $('cobrar').onclick();
  await talking;
  assert.equal(aborted, 1); // the microphone was stopped by the button, not left open behind the QR
  assert.equal($('app').dataset.viewing, '1');
  assert.equal(orders.length, 1);
});

// Codex, PR #45 (round 3): the new charge shows even while the list is still being read again.
test('cashier.html: a charge just made stays on screen while GET /orders is still slow', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const made = { id: 'o1', concept: 'Café', amount_cents: 3000, list_cents: 3000, status: 'pending', expires_at: Math.floor(Date.now() / 1000) + 300, attempt: 'x', qr_image: 'AAAA' };
  const ticks = [], els = {}, $ = (id) => (els[id] ??= el()); let slow = null, release = () => {}, orders = [];
  const fetch = async (url, init = {}) => {
    const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
    if (init.method === 'POST') { slow = new Promise((r) => { release = r; }); return reply(201, made); }
    if (url === '/api/orders') { await slow; return reply(200, [...orders]); }
    return reply(200, url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : {});
  };
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval: (f) => ticks.push(f), document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  }));
  slow = Promise.resolve(); await new Promise((r) => setTimeout(r, 30));
  $('menu').children[0].onclick();
  const charging = $('cobrar').onclick(); await new Promise((r) => setTimeout(r, 20)); // POST done, list still on its way
  ticks[1](); // the one-second repaint
  assert.equal($('app').dataset.viewing, '1');
  assert.equal($('detalle').hidden, false);
  orders.push(made); release(); await charging;
  assert.equal($('detalle').hidden, false);
});

// H3: only the final result decides, the provisional text is shown; a blocked mic says so; a payment notice never cuts a reading.
test('cashier.html H3: final-only decisions, live transcript, mic errors, held payment notices', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  // each heard item: a string (final), {interim, final} (provisional first), or {error}
  const run = async (heard, { during, onReady } = {}) => {
    const orders = [], said = [], seen = [], rings = [], els = {}, $ = (id) => (els[id] ??= el()); let ticks = [];
    const fetch = async (url, init = {}) => {
      const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
      if (init.method === 'POST') {
        const body = JSON.parse(init.body);
        if (url === '/api/agent') return reply(200, { lines: [{ id: 'cafe', qty: 1 }], incomplete: false, doubts: [], notice: 'por reglas, sin IA' });
        orders.push(body); return reply(201, { id: 'o1', recorded: body.method !== 'codi', method: body.method });
      }
      return reply(200, url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [] : {});
    };
    const window = {
      SpeechRecognition: class {
        start() {
          const h = heard.shift() ?? '', r = (t, isFinal) => Object.assign([{ transcript: t }], { isFinal });
          setTimeout(() => {
            if (h.error) this.onerror?.({ error: h.error });
            else {
              const g = typeof h === 'string' ? { final: h } : h, show = () => seen.push($('agentStatus').textContent);
              if (g.interim) { this.onresult?.({ results: [r(g.interim, false)] }); show(); }
              if (g.finals || g.final) { this.onresult?.({ results: (g.finals ?? [g.final]).map((x) => r(x, true)) }); show(); }
            }
            this.onend();
          }, 0);
        }
        abort() {}
      },
      speechSynthesis: { cancel() {}, speak(u) { said.push(u.text); during?.(u.text, $); setTimeout(() => u.onend?.(), 0); } },
    };
    const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window, setInterval: (f) => ticks.push(f), setTimeout: (f, ms) => { const x = setTimeout(f, ms); if (ms > 1000) x.unref(); return x; }, clearTimeout, Date,
      SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } }, speechSynthesis: window.speechSynthesis, document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
    });
    vm.runInContext(code, ctx); onReady?.(ctx);
    await new Promise((r) => setTimeout(r, 30));
    await $('mic').onclick();
    return { orders, said, seen, $, ctx };
  };
  // A provisional «cobra» that never becomes final, or is followed by a negative final, charges nothing.
  assert.equal((await run(['un café', 'efectivo', { interim: 'cobra' }])).orders.length, 0);
  assert.equal((await run(['un café', 'efectivo', { interim: 'cobra', final: 'no cobres' }])).orders.length, 0);
  // The control: a final «confirmo» charges once; the provisional text was shown while listening.
  const ok = await run(['un café', 'efectivo', { interim: 'confir', final: 'confirmo' }]);
  assert.equal(ok.orders.length, 1);
  assert.ok(ok.seen.some((t) => /Escuchando: «confir»/.test(t)), ok.seen.join('|'));
  assert.equal('state' in ok.$('mic').dataset, false); // the ring is gone when the flow ends, not just emptied
  // The final result replaces the provisional text on screen (one → two cafés), also when it arrives alone.
  const fixed = await run(['un café', 'efectivo', { interim: 'un café', final: 'dos cafés' }, ]);
  assert.deepEqual(fixed.seen.slice(-2), ['🎙 Escuchando: «un café»', '🎙 Escuchando: «dos cafés»']);
  assert.deepEqual((await run([{ final: 'dos cafés' }])).seen, ['🎙 Escuchando: «dos cafés»']); // a final that comes alone is shown too
  // A reading's 15 s guard must not fire after it ended: it would switch off the ring of the state that follows.
  const timers = [];
  const guard = await run(['un café'], { onReady: (c) => { const real = c.setTimeout; c.setTimeout = (f, ms) => { const x = real(f, ms); if (ms > 1000) timers.push([f, x]); return x; }; c.clearTimeout = (x) => { const i = timers.findIndex((y) => y[1] === x); if (i >= 0) timers.splice(i, 1); clearTimeout(x); }; } });
  assert.equal(timers.filter(([f]) => /res\(false\)/.test(String(f))).length, 0); // every guard was cleared when its reading ended
  // Any reading that ends (the catalog flow also uses say) leaves no «speaking» ring behind.
  const after = await run(['un café', 'efectivo', 'confirmo']);
  await vm.runInContext("say('Guardado.')", after.ctx);
  assert.equal('state' in after.$('mic').dataset, false);
  // Several final fragments are read as one phrase: a later «no cobres» or «y quita el pan» spoils the first «confirmo».
  for (const finals of [['confirmo', 'no cobres'], ['cobra', 'y quita el pan']]) assert.equal((await run(['un café', 'efectivo', { finals }])).orders.length, 0, finals.join(' + '));
  assert.equal((await run(['un café', 'efectivo', { finals: ['sí', 'cobra'] }])).orders.length, 1);
  // A blocked microphone is named; nothing is charged.
  const blocked = await run([{ error: 'not-allowed' }]);
  assert.match(blocked.$('err').textContent, /micrófono está bloqueado/);
  assert.equal(blocked.orders.length, 0);
  // A payment notice that arrives while the flow talks waits until it ends; it is spoken then, never in the middle.
  let page; // the page's own speak(), called while the flow is reading
  const held = await run(['un café', 'efectivo', 'confirmo'], { during: (text) => { if (text === '¿Qué hay que cobrar?') page.speak('Ya cayó el pago de 30 pesos'); }, onReady: (c) => { page = c; } });
  assert.equal(held.orders.length, 1);
  assert.equal(held.said.filter((x) => /Ya cayó/.test(x)).length, 1); // not lost
  assert.match(held.said.at(-1), /Ya cayó el pago/); // spoken after the flow, never between its prompts
});

// H4 (U05, U17): a slow POST shows «Creando cobro…» and gives it back; the QR takes focus once; editor rows are named for a screen reader.
test('cashier.html H4: progress while the charge is created, focus on the QR, named editor rows', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  assert.match(html, /interactive-widget=resizes-content/); // the fixed bar rides above the keyboard instead of under it
  const el = () => ({ children: [], dataset: {}, style: {}, attrs: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this['on' + t] = f; }, scrollIntoView() {}, focus() {} });
  const made = { id: 'o1', concept: 'Café', amount_cents: 3000, list_cents: 3000, status: 'pending', expires_at: Math.floor(Date.now() / 1000) + 300, attempt: 'x', qr_image: 'AAAA' };
  const els = {}, $ = (id) => (els[id] ??= el()); let release = () => {}, orders = [], focused = 0; const ticks = [];
  const fetch = async (url, init = {}) => {
    const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
    if (init.method === 'POST') { await new Promise((r) => { release = r; }); orders = [made]; return reply(201, made); }
    return reply(200, url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [...orders] : {});
  };
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval: (f) => ticks.push(f), document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  });
  vm.runInContext(code, ctx);
  await new Promise((r) => setTimeout(r, 30));
  $('detalle').focus = () => { focused++; };
  $('menu').children[0].onclick();
  const charging = $('cobrar').onclick(); await new Promise((r) => setTimeout(r, 20));
  assert.equal($('cobrar').textContent, 'Creando cobro…');
  for (const tick of ticks) tick(); // the one-second repaints must not give the button back while the POST is slow
  assert.equal($('cobrar').textContent, 'Creando cobro…');
  assert.equal($('ok').textContent, 'Creando cobro…');
  release(); await charging;
  assert.notEqual($('cobrar').textContent, 'Creando cobro…');
  assert.equal($('ok').textContent, '');
  assert.equal(focused, 1);
  // Editor rows: the price and the delete button say which product they belong to, and follow the name.
  vm.runInContext("addRow({ name: 'Café', priceCents: 3000 })", ctx);
  const [name, price, remove] = $('filasCatalogo').children.at(-1).children;
  assert.deepEqual([price.attrs['aria-label'], remove.attrs['aria-label']], ['Precio de Café', 'Borrar Café']);
  name.value = 'Té'; name.oninput();
  assert.deepEqual([price.attrs['aria-label'], remove.attrs['aria-label']], ['Precio de Té', 'Borrar Té']);
});

// H5 (U21): the big number of the day is only what the server confirmed; cash and transfers are said apart, unverified.
test('cashier.html H5: «Confirmado hoy» is CoDi confirmed, and unverified money is not added into it', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = (tag) => ({ tag, children: [], dataset: {}, style: {}, attrs: {}, textContent: '', className: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, addEventListener() {}, scrollIntoView() {}, focus() {} });
  const els = {}, $ = (id) => (els[id] ??= el());
  const day = { codi: { cents: 3000, listCents: 3000, count: 1 }, cash: { cents: 2000, count: 1 }, transfer: { cents: 500, count: 1 }, top: [], exceptions: [] };
  let failDay = false;
  const fetch = async (url) => (failDay && url === '/api/day' ? { ok: false, status: 500, json: async () => ({}) } : { ok: true, status: 200, json: async () => (url === '/api/day' ? day : url === '/api/catalog' ? { version: 0, chargeMode: 'live', items: [] } : url === '/api/orders' ? [] : {}) });
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
    ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
  });
  vm.runInContext(code, ctx);
  await new Promise((r) => setTimeout(r, 30));
  await vm.runInContext("tab = 'reports'; paintDay()", ctx);
  const [label, total, confirmed, unverified] = $('corteDatos').children;
  assert.equal(label.textContent, 'Confirmado hoy (CoDi)');
  assert.equal(total.textContent, '$30.00'); // not $55.00
  assert.match(confirmed.textContent, /Confirmado por el servidor \$30\.00/);
  assert.equal(unverified.textContent, 'Efectivo y transferencia, sin verificar: $25.00');
  // Test mode: a $30.00 list sale collected one cent. The list total is shown, never claimed as confirmed by the server.
  Object.assign(day.codi, { cents: 1, listCents: 3000 });
  await vm.runInContext("tab = 'reports'; paintDay()", ctx);
  const [head, big, line] = $('corteDatos').children;
  assert.equal(head.textContent, 'Vendido hoy (CoDi)');
  assert.equal(big.textContent, '$30.00');
  assert.equal(line.textContent, '1 cobro CoDi');
  // A failed refresh replaces the data, so the hour of the data it replaced goes too (AU-07).
  assert.match($('reportUpdatedAt').textContent, /^Actualizado a las /);
  failDay = true;
  await vm.runInContext("tab = 'reports'; paintDay()", ctx);
  assert.equal($('reportUpdatedAt').textContent, '');
});

for (const button of ["cobrar", "efectivo", "transferencia"]) {
  test(`cashier.html: ${button} locks the sale and retries the same attempt`, async () => {
    const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
    const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
    const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {} });
    const store = { token: '1' }, sent = [];
    let version = 0, next = null, release;
    const held = new Promise(resolve => { release = resolve; });
    const fetch = async (url, init) => {
      const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
      if (init.method === 'POST') { sent.push(JSON.parse(init.body)); await held; return reply(...next); }
      if (url === '/api/catalog') return reply(200, { version, chargeMode: 'test', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] });
      return reply(200, url === '/api/orders' ? [] : { fee: 0, codiAcceptance: {} });
    };
    const boot = async () => {
      const els = {}, $ = (id) => (els[id] ??= el());
      vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
        ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
        sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
      }));
      await new Promise((r) => setTimeout(r, 20));
      return $;
    };
    const $ = await boot();
    $("menu").children[0].onclick();
    next = [502, { error: "caído" }];
    const pending = $(button).onclick();
    assert.strictEqual($("saleFields").disabled, true);
    assert.strictEqual($("mic").disabled, true);
    assert.strictEqual($("cobrar").disabled, true);
    assert.strictEqual($("efectivo").disabled, true);
    $("menu").children[0].onclick();
    await $("efectivo").onclick();
    assert.strictEqual(sent.length, 1);
    assert.deepStrictEqual(sent[0].lines, [{ id: "cafe", qty: 1 }]);
    release();
    await pending;
    assert.strictEqual($("saleFields").disabled, false);
    assert.strictEqual($("mic").disabled, false);
    await $(button).onclick();
    assert.strictEqual(sent.length, 2);
    assert.strictEqual(sent[1].attempt, sent[0].attempt);
    assert.deepStrictEqual(sent[1].lines, [{ id: "cafe", qty: 1 }]);
  });
}

test("cashier.html: manual charge locks inputs and retries the same attempt", async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {} });
  const store = { token: '1' }, sent = [];
  let version = 0, next = null, release;
  const held = new Promise(resolve => { release = resolve; });
  const fetch = async (url, init) => {
    const reply = (status, d) => ({ ok: status < 300, status, json: async () => d });
    if (init.method === 'POST') { sent.push(JSON.parse(init.body)); await held; return reply(...next); }
    if (url === '/api/catalog') return reply(200, { version, chargeMode: 'test', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] });
    return reply(200, url === '/api/orders' ? [] : { fee: 0, codiAcceptance: {} });
  };
  const boot = async () => {
    const els = {}, $ = (id) => (els[id] ??= el());
    vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    }));
    await new Promise((r) => setTimeout(r, 20));
    return $;
  };
  const $ = await boot();
  $("concepto").value = "Café manual";
  $("monto").value = "30.00";
  next = [502, { error: "caído" }];
  const pending = $("chargeManual").onclick();
  assert.strictEqual($("saleFields").disabled, true);
  assert.strictEqual($("mic").disabled, true);
  await $("chargeManual").onclick();
  assert.strictEqual(sent.length, 1);
  assert.strictEqual(sent[0].concept, "Café manual");
  assert.strictEqual(sent[0].amount, "30.00");
  assert.strictEqual(sent[0].method, "codi");
  release();
  await pending;
  assert.strictEqual($("saleFields").disabled, false);
  await $("chargeManual").onclick();
  assert.strictEqual(sent.length, 2);
  assert.strictEqual(sent[1].concept, "Café manual");
  assert.strictEqual(sent[1].amount, "30.00");
  assert.strictEqual(sent[1].method, "codi");
  assert.strictEqual(sent[1].attempt, sent[0].attempt);
});

test('cashier.html: the privacy notice names the AI only when the server uses it, and the voice service only with voice', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ hidden: true, children: [], dataset: {}, style: {}, textContent: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  for (const ai of [false, true]) for (const talks of [false, true]) {
    const fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/catalog' ? { version: 0, chargeMode: 'live', agent: { ai }, items: [] } : url === '/api/orders' ? [] : {}) });
    const els = {}, $ = (id) => (els[id] ??= el());
    const window = talks ? { webkitSpeechRecognition: class {}, speechSynthesis: { cancel() {}, getVoices: () => [] } } : {};
    vm.runInContext(code, vm.createContext({ AbortController, clearTimeout, ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window, speechSynthesis: window.speechSynthesis, setTimeout, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
      sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} },
    }));
    await new Promise((r) => setTimeout(r, 30));
    assert.deepEqual([$('aiNotice').hidden, $('aiText').hidden, $('voiceText').hidden], [!(ai || talks), !ai, !talks], `ai=${ai} voice=${talks}`);
  }
});
