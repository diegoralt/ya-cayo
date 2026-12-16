import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent, splitEdits, spokenTotal } from '../public/voice.js';
import { readFileSync } from 'node:fs';

test('cashier.html: proposals come from POST /api/agent; no rules engine left in the browser', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /api\('\/agent'/);
  assert.doesNotMatch(html, /function propose\(|const NUM|new RegExp/);
  assert.match(html, /pending = m\.pending/); // a doubtful proposal blocks «Cobrar» and adds nothing
});

test('cashier.html issues /pay/ links (not the old /pagar/ ones)', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /location\.origin \+ '\/pay\/' \+ order\.token/);
  assert.doesNotMatch(html, /\/pagar\//);
});

test('cashier.html: no menu, prices or amount math in the browser; it sends lines', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /const MENU/);
  assert.doesNotMatch(html, /Math\.min\(total/);
  assert.doesNotMatch(html, /id="demo"/);
  assert.match(html, /api\('\/catalog'\)/);
  assert.match(html, /lines: ticketLines\(\)/);
});

test('cashier.html: external AI notice, version token, text-only rendering', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /servicio externo de inteligencia artificial recibe lo que escribes/);
  assert.match(html, /mine !== ver/);
  assert.match(html, /edit\(\); qty\[i\.id\]/); // editing a line invalidates the pending proposal
  assert.doesNotMatch(html, /innerHTML\s*=\s*[^'\s]|insertAdjacentHTML|outerHTML/); // only `innerHTML = ''` (clearing) is allowed
});

test('cashier.html: editing a complete proposal blocks «Cobrar» until it is confirmed again (Codex in PR #19)', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  // Runs the page's own ticket state and gate in a sandbox with stub buttons.
  const code = html.slice(html.indexOf('let agentInfo'), html.indexOf('function paintAgent'));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false, textContent: '' });
  const run = (src) => vm.runInContext(src, ctx), ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $ });
  run(code + ';globalThis.s = { edit, gate, set: (v) => { proposed = v.proposed; blocked = v.blocked; doubts = v.doubts; }, get blocked() { return blocked; }, get doubts() { return doubts; } };');
  run('s.set({ proposed: true, blocked: false, doubts: [] }); s.gate();');
  assert.equal($('cobrar').disabled, false); // a complete proposal can be charged
  run('s.edit(); s.gate();');
  assert.equal(run('s.blocked'), true);
  assert.equal($('cobrar').disabled, true);
  assert.equal($('efectivo').disabled, true);
  assert.equal($('transferencia').disabled, true);
  assert.equal(run('s.doubts.length'), 1); // the box with «Confirmar ticket» says why
  run('s.set({ proposed: false, blocked: false, doubts: [] }); s.edit(); s.gate();'); // a ticket built by hand needs no confirmation
  assert.equal($('cobrar').disabled, false);

  // A proposal adds or takes out whole, or not at all (plan §7.1).
  run('globalThis.m = mergeLines;');
  const name = (id) => id, merge = (cur, lines, sign = 1, incomplete = false, doubts = []) => JSON.parse(JSON.stringify(ctx.m(cur, { lines, incomplete, doubts }, sign, name)));
  assert.deepEqual(merge({ pan: 1 }, [{ id: 'cafe', qty: 2 }]).next, { pan: 1, cafe: 2 });
  const doubt = merge({ pan: 1 }, [{ id: 'cafe', qty: 2 }], 1, true, ['no reconocí: un pastel']);
  assert.deepEqual([doubt.next, doubt.pending.title], [undefined, 'No agregué nada: 2 cafe']);
  assert.deepEqual(merge({ cafe: 2 }, [{ id: 'cafe', qty: 1 }], -1).next, { cafe: 1 });
  assert.match(merge({ pan: 1 }, [{ id: 'cafe', qty: 1 }], -1).pending.title, /^No quité nada/);
  assert.equal(merge({ cafe: 19 }, [{ id: 'cafe', qty: 2 }]).next, undefined);
  run('pending = { title: "x", doubts: [] }; gate();');
  assert.equal($('cobrar').disabled, true);
});

test('cashier.html: a menu photo only fills the draft: updates known names, adds new ones, removes none', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('const plain'), html.indexOf("$('fotoBtn').onclick"));
  const row = (name, price) => ({ children: [{ value: name }, { value: price }], dataset: {} });
  const rows = [row('Café', '30'), row('Jugo', '25')], box = { children: rows, get lastChild() { return rows.at(-1); } }, note = {};
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, editorRevision: 0, catSaving: false, catStale: false, catalogFeedback() {}, paintCatalogEditor() {}, creating: false, $: (id) => (id === 'filasCatalogo' ? box : note), addRow: (p) => rows.push(row(p.name, p.priceCents ?? '')), dirty: false });
  vm.runInContext(code, ctx);
  ctx.fillFromPhoto([{ name: 'cafe', priceCents: 2800 }, { name: 'Jugo', priceCents: null }, { name: 'Torta', priceCents: null }]);
  assert.deepEqual(rows.map((r) => [r.children[0].value, r.children[1].value]), [['Café', '28.00'], ['Jugo', '25'], ['Torta', '']]);
  assert.equal(ctx.dirty, true);
  assert.match(note.textContent, /Nuevo: Torta \(falta el precio\)/);
});

test('cashier.html: what the rules do not understand goes to the AI, fills the draft, and a stale answer is dropped', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('const cents ='), html.indexOf('// Photo of the menu'));
  const rows = [{ children: [{ value: 'Café' }, { value: '30' }], dataset: {} }], note = {}, sent = [];
  let meanwhile = () => {};
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
    $: (id) => (id === 'filasCatalogo' ? { children: rows } : note), pesos: (c) => '$' + (c / 100).toFixed(2), agentInfo: { ai: true }, cancelled: false,
    editorRevision: 0, catSaving: false, catStale: false, catalogFeedback() {}, paintCatalogEditor() {}, speak() {}, dirty: false, parseCatalogCommand: () => ({ error: 'No cambié nada.' }),
    api: async (route, init) => { sent.push([route, JSON.parse(init.body)]); meanwhile(); return { changes: [{ index: 0, priceCents: 3500 }] }; },
  });
  vm.runInContext(code, ctx);
  await ctx.applyVoice('súbele cinco al café');
  assert.deepEqual(sent[0], ['/catalog/command', { text: 'súbele cinco al café', items: [{ name: 'Café', priceCents: 3000 }] }]);
  assert.equal(rows[0].children[1].value, '35.00');
  assert.match(note.textContent, /con IA/);
  meanwhile = () => { rows[0].children[1].value = '40'; };
  await ctx.applyVoice('súbele cinco al café');
  assert.equal(rows[0].children[1].value, '40');
  assert.match(note.textContent, /cambió mientras pensaba/);
});

test('cashier.html: saving by voice reads every change and needs the exact phrase on the same draft', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('const cents ='), html.indexOf('// Photo of the menu'));
  const run = async ({ heard = 'guarda los cambios', rows = [['cafe', 'Café', '35'], ['', 'Té', '20']], meanwhile } = {}) => {
    const els = rows.map(([id, name, price]) => ({ children: [{ value: name }, { value: price }], dataset: { id } })), out = { said: [], saved: 0 }, texts = {};
    const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
      $: (id) => (id === 'filasCatalogo' ? { children: els } : (texts[id] ??= {})), pesos: (c) => '$' + (c / 100).toFixed(2), parseIntent, spokenTotal, cancelled: false, Date,
      catalogLoaded: true, catalog: [{ id: 'cafe', name: 'Café', priceCents: 3000 }, { id: 'jugo', name: 'Jugo', priceCents: 2500 }], ticketLines: () => [],
      say: async (t) => { out.said.push(t); return true; }, sayOrStop: async (t) => { out.said.push(t); },
      listen: async () => { meanwhile?.(els); return heard; }, saveCatalog: async () => { out.saved++; return true; },
    });
    vm.runInContext(code, ctx);
    ctx.applyVoice = async () => { els[0].children[1].value = '40'; return true; };
    if (Array.isArray(heard)) ctx.listen = async () => heard.shift() ?? '';
    await ctx.confirmSave();
    return out;
  };
  const ok = await run();
  assert.equal(ok.saved, 1);
  assert.equal(ok.said[0], 'Café de 30 pesos a 35 pesos. nuevo: Té, 20 pesos. se quita Jugo. Di otro cambio, o: guarda los cambios.');
  assert.equal((await run({ heard: 'sí' })).saved, 0);
  // Another change instead of the phrase: applied, read again in full, and then saved.
  const again = await run({ heard: ['sube el café a 40', 'guarda los cambios'] });
  assert.deepEqual([again.saved, again.said.length], [1, 3]);
  assert.match(again.said[1], /a 40 pesos/);
  assert.equal((await run({ meanwhile: (els) => { els[0].children[1].value = '99'; } })).saved, 0);
  assert.equal((await run({ rows: [['cafe', 'Café', '']] })).saved, 0);
  assert.equal((await run({ rows: Array.from({ length: 6 }, (_, i) => ['', `P${i}`, '10']) })).saved, 0); // 6 new + 2 removed: too many
});

test('cashier.html: a long read-back is not given up while it is still being spoken', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('// Best installed Spanish voice'), html.indexOf('function speak(txt)'))
    + html.slice(html.indexOf('const say = (txt)'), html.indexOf('// The prompts of the flow'));
  let waited;
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, ring() {}, SpeechSynthesisUtterance: class {}, speechSynthesis: { cancel() {}, speak() {} }, setTimeout: (_, ms) => { waited = ms; } });
  const text = 'Café de 30 pesos a 35 pesos. '.repeat(10); // about 20 s of speech
  vm.runInContext(code + '\nsay(text)', Object.assign(ctx, { text }));
  assert.ok(waited >= text.length * 90);
});

test('cashier.html: after a menu photo the first «Guardar» only asks to check the products', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf("$('guardarCatalogo').onclick"), html.indexOf('// Asks the server what'));
  const els = {}, $ = (id) => (els[id] ??= {});
  let saved = 0;
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $, fromPhoto: true, saveCatalog: () => { saved++; } });
  vm.runInContext(code, ctx);
  $('guardarCatalogo').onclick();
  assert.equal(saved, 0);
  assert.match($('estadoCatalogo').textContent, /borra con ✕/);
  $('guardarCatalogo').onclick();
  assert.equal(saved, 1);
});

test('cashier.html: a phrase that takes out and adds applies every part or none (PR #40)', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false, textContent: '', value: '' });
  let second = 'ok'; // what the server answers for the part that adds
  const api = async (_, { body }) => {
    const id = /caf/.test(JSON.parse(body).text) ? 'cafe' : 'pan';
    if (id === 'pan' && second === 'fail') throw new Error('Sin conexión');
    return id === 'pan' && second === 'doubt' ? { lines: [], incomplete: true, doubts: ['no reconocí'] } : { lines: [{ id, qty: 1 }], incomplete: false, doubts: [] };
  };
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $, api, parseIntent, splitEdits, catalogLoaded: true, catalog: [{ id: 'cafe', name: 'Café' }, { id: 'pan', name: 'Pan' }], paintAgent() {} });
  const run = (src) => vm.runInContext(src, ctx);
  run('let qty, ver = 0, proposed = false, notice;' + cut('let doubts = [], blocked', 'function paintAgent') + cut('async function proposeText', 'const submitText'));
  const say = async (answer) => { second = answer; await run('qty = { cafe: 2, pan: 1 }; pending = null; proposeText("quita un café y agrega un pan")'); run('gate()'); return run('JSON.stringify(qty)'); };
  assert.equal(await say('ok'), '{"cafe":1,"pan":2}');
  assert.equal($('cobrar').disabled, false);
  assert.equal(await say('doubt'), '{"cafe":2,"pan":1}');
  assert.equal(run('pending.title'), 'No cambié nada');
  assert.equal($('cobrar').disabled, true);
  assert.equal(await say('fail'), '{"cafe":2,"pan":1}');
  assert.equal($('err').textContent, 'Sin conexión');
});

test('cashier.html: losing the server disables the four charge buttons until it answers again (PR #40)', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false });
  let online = true;
  const fetch = async () => { if (!online) throw new TypeError('Failed to fetch'); return { ok: true, status: 200, json: async () => [] }; };
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $, fetch, catalogLoaded: true, catalog: [{}], paintList() {}, paintDetail() {} });
  const run = (src) => vm.runInContext(src, ctx);
  run("let token = '1', orders = [], selId = null, previous = {}, pinnedOrder = null, orderReadVersion = 0;" + cut('function findOrder(', 'function replaceOrder(') + cut('function mergeOrderViews(', 'async function openOrder') + cut('// Retry-After', '// Three tabs') + cut('let doubts = [], blocked', 'function paintAgent') + cut('let busy = false', '// The sale id stays'));
  const off = () => ['cobrar', 'efectivo', 'transferencia', 'chargeManual'].map((id) => $(id).disabled);
  online = false; await run('refresh()');
  assert.deepEqual(off(), [true, true, true, true]);
  await assert.rejects(run("api('/orders')"), /Sin conexión con el servidor/);
  online = true; await run('refresh()');
  assert.deepEqual(off(), [false, false, false, false]);
  online = false; await run('refresh()'); run('pending = { doubts: [] }');
  online = true; await run('refresh()');
  assert.deepEqual(off(), [true, true, true, false]); // doubts still block the ticket, not the manual charge
});

// Plan visual-design-review H3: why the last refresh failed.
test('cashier.html: refresh tells a busy service and a failing one apart from a lost connection (H3)', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false });
  let online = true, status = 0;
  const fetch = async () => { if (!online) throw new TypeError('Failed to fetch'); if (status) return { ok: false, status, json: async () => ({}) }; return { ok: true, status: 200, json: async () => [] }; };
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $, fetch, catalogLoaded: true, catalog: [{}], paintList() {}, paintDetail() {} });
  const run = (src) => vm.runInContext(src, ctx);
  run("let token = '1', orders = [], selId = null, previous = {}, pinnedOrder = null, orderReadVersion = 0;" + cut('function findOrder(', 'function replaceOrder(') + cut('function mergeOrderViews(', 'async function openOrder') + cut('// Retry-After', '// Three tabs') + cut('let doubts = [], blocked', 'function paintAgent') + cut('let busy = false', '// The sale id stays'));
  online = false; await run('refresh()'); assert.equal(run('failKind'), 'offline');
  online = true; status = 429; await run('refresh()'); assert.equal(run('failKind'), 'busy');
  status = 503; await run('refresh()'); assert.equal(run('failKind'), 'service');
  status = 0; await run('refresh()');
});

// Retry-After pauses the polling (reads only) and the polling resumes afterwards.
test('cashier.html: after a 429 with Retry-After the refresh stays quiet until the pause ends (H3)', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false });
  let calls = 0, busy429 = true;
  const fetch = async () => { calls++; return busy429 ? { ok: false, status: 429, headers: { get: () => '60' }, json: async () => ({}) } : { ok: true, status: 200, json: async () => [] }; };
  const realNow = Date.now; let now = realNow();
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, creating: false, $, fetch, catalogLoaded: true, catalog: [{}], paintList() {}, paintDetail() {}, Date: { now: () => now, parse: Date.parse } });
  const run = (src) => vm.runInContext(src, ctx);
  run("let token = '1', orders = [], selId = null, previous = {}, pinnedOrder = null, orderReadVersion = 0;" + cut('function findOrder(', 'function replaceOrder(') + cut('function mergeOrderViews(', 'async function openOrder') + cut('// Retry-After', '// Three tabs') + cut('let doubts = [], blocked', 'function paintAgent') + cut('let busy = false', '// The sale id stays'));
  await run('refresh()'); await run('refresh()'); assert.equal(calls, 1); // the second call falls inside the pause
  now += 61000; busy429 = false; await run('refresh()'); assert.equal(calls, 2);
  assert.equal(run('failed'), false);
});

test('cashier.html: sign-in uses PKCE; a code with another state is never exchanged', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('// Sign-in:'), html.indexOf('function label('));
  const store = {}, calls = [], els = {};
  let sentTo, reloads = 0, replaced = 0;
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout,
    $: (id) => (els[id] ??= {}), show() {}, refresh() {}, crypto, btoa, TextEncoder, URLSearchParams, history: { replaceState() { replaced++; } },
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    location: { origin: 'https://caja', search: '', assign: (u) => { sentTo = new URL(u); }, reload: () => { reloads++; } },
    fetch: async (url, init) => { calls.push([url, init]); return { ok: true, json: async () => (url === '/config' ? { authUrl: 'https://auth', clientId: 'c1' } : { access_token: 'T' }) }; },
  });
  const run = (src) => vm.runInContext(src, ctx);
  run("let token = '';" + code);
  await run('signIn()');
  const saved = JSON.parse(store.pkce);
  const sha = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(saved.verifier))).toString('base64url');
  assert.deepEqual([sentTo.pathname, sentTo.searchParams.get('code_challenge'), sentTo.searchParams.get('state')], ['/oauth2/authorize', sha, saved.state]);
  assert.equal(sentTo.searchParams.get('lang'), 'es'); // managed login in Spanish

  ctx.location.search = '?code=abc&state=forged';
  await run('finishSignIn().catch(failSignIn)');
  assert.equal(calls.filter(([u]) => u.endsWith('/oauth2/token')).length, 0);
  assert.equal(store.pkce, undefined); // single use

  store.pkce = JSON.stringify(saved);
  ctx.location.search = `?code=abc&state=${saved.state}`;
  await run('finishSignIn()');
  assert.equal(calls.at(-1)[1].body.get('code_verifier'), saved.verifier);
  assert.equal(store.token, 'T');

  store.cart = '{}';
  const leave = { disabled: false, textContent: 'Salir' }; ctx.leave = leave; await run('signOut(leave)');
  assert.deepEqual([leave.disabled, leave.textContent], [true, 'Saliendo…']); // A06
  assert.deepEqual([store.token, store.cart, sentTo.pathname], [undefined, undefined, '/logout']);

  ctx.onpageshow({ persisted: false });
  ctx.onpageshow({ persisted: true }); // restored by «Atrás»
  assert.equal(reloads, 1);

  store.pkce = JSON.stringify(saved); els.loginerr = {}; replaced = 0;
  const sent = calls.length;
  ctx.location.search = `?error=access_denied&error_description=EVIL&state=${saved.state}`;
  await run('finishSignIn().catch(failSignIn)');
  assert.deepEqual([calls.length, store.pkce, replaced], [sent, undefined, 1]);
  assert.equal(els.loginerr.textContent, 'El acceso no se completó. Vuelve a tocar «Entrar».'); // A03: fixed text, never EVIL
});

test('cashier.html: a 401 or no_merchant answer signs out, and the reloaded page starts without a cart', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf("let token = ''; try"), html.indexOf('// Three tabs;'));
  const restore = html.slice(html.indexOf('try { if (!token) sessionStorage'), html.indexOf('finishSignIn().catch(failSignIn);\nshow()'));
  for (const [status, body, notice] of [[401, {}, 'Tu sesión terminó y se descartó la cuenta que armabas. Entra de nuevo: los cobros ya creados siguen en la lista.'], [403, { code: 'no_merchant', error: 'Sin negocio' }, 'Sin negocio']]) {
    const store = { token: 'T', cart: '{"qty":{"cafe":1}}' }, els = {};
    let reloads = 0;
    const page = () => vm.createContext({ AbortController, setTimeout, clearTimeout,
      $: (id) => (els[id] ??= {}), location: { reload: () => { reloads++; } },
      sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
      fetch: async () => ({ ok: false, status, json: async () => body }),
    });
    await assert.rejects(vm.runInContext(code + ";api('/orders')", page()), { message: notice });
    assert.deepEqual([reloads, store.token], [1, undefined]);
    const next = page();
    vm.runInContext('let qty = {}, sale, blocked, doubts, proposed, pending, catalogVersion;' + code + restore, next);
    assert.deepEqual([store.cart, JSON.stringify(vm.runInContext('qty', next)), els.loginerr.textContent], [undefined, '{}', notice]);
  }
});

// Plan visual-design-review H3: client deadlines and honest error classes.
test('cashier.html: api separates a busy service, a failing service and a stalled response from a lost connection', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('// Retry-After'), html.indexOf('// Three tabs;'));
  let reply;

  // Case 1: busy service (429)
  reply = async () => ({ ok: false, status: 429, json: async () => ({}) });
  const ctx1 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: (u, init) => reply(u, init) });
  vm.runInContext(code, ctx1);
  const api1 = (route, init) => vm.runInContext('api', ctx1)(route, init);
  await assert.rejects(api1('/orders'), (e) => e.busy === true && e.status === 429 && /ocupado/.test(e.message));

  // Case 2: failing service (502)
  reply = async () => ({ ok: false, status: 502, json: async () => ({}) });
  const ctx2 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: (u, init) => reply(u, init) });
  vm.runInContext(code, ctx2);
  const api2 = (route, init) => vm.runInContext('api', ctx2)(route, init);
  await assert.rejects(api2('/orders'), (e) => e.service === true && /No pudimos completar/.test(e.message));

  // Case 3: conflict (409)
  reply = async () => ({ ok: false, status: 409, json: async () => ({ error: 'el catálogo cambió' }) });
  const ctx3 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: (u, init) => reply(u, init) });
  vm.runInContext(code, ctx3);
  const api3 = (route, init) => vm.runInContext('api', ctx3)(route, init);
  await assert.rejects(api3('/orders'), (e) => e.status === 409 && e.message === 'el catálogo cambió' && e.busy === undefined && e.service === undefined);

  // Case 4: lost connection (TypeError)
  reply = async () => { throw new TypeError('Failed to fetch'); };
  const ctx4 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: (u, init) => reply(u, init) });
  vm.runInContext(code, ctx4);
  const api4 = (route, init) => vm.runInContext('api', ctx4)(route, init);
  await assert.rejects(api4('/orders'), (e) => /Sin conexión con el servidor/.test(e.message) && e.timeout === undefined);

  // Cases 5 and 6: simulated timeout and the deadlines used
  const replyTimeout = (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
  const ctx5 = vm.createContext({
    AbortController,
    setTimeout: (f) => { queueMicrotask(f); return 1; },
    clearTimeout,
    token: 't',
    signedOut() {},
    fetch: (u, init) => replyTimeout(u, init)
  });
  vm.runInContext(code, ctx5);
  const api5 = (route, init) => vm.runInContext('api', ctx5)(route, init);

  await assert.rejects(api5('/orders'), (e) => e.timeout === true && /tarda demasiado/.test(e.message));

  // Context that records the deadlines
  const waits = [];
  const ctx6 = vm.createContext({
    AbortController,
    setTimeout: (f, ms) => { waits.push(ms); queueMicrotask(f); return 1; },
    clearTimeout,
    token: 't',
    signedOut() {},
    fetch: (u, init) => replyTimeout(u, init)
  });
  vm.runInContext(code, ctx6);
  const api6 = (route, init) => vm.runInContext('api', ctx6)(route, init);

  // Calls that must time out
  await assert.rejects(api6('/orders'), (e) => e.timeout === true && /tarda demasiado/.test(e.message));
  await assert.rejects(api6('/orders', { method: 'POST' }), (e) => e.timeout === true && /tarda demasiado/.test(e.message));

  // Case 7: headers arrive, the body stalls, the deadline aborts the read: still a timeout, not a lost connection
  const stalled = (u, init) => Promise.resolve({ ok: true, status: 200, json: () => new Promise((_, rej) => { const abort = () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })); init.signal.aborted ? abort() : init.signal.addEventListener('abort', abort); }) });
  const ctx7 = vm.createContext({ AbortController, setTimeout: (f) => { queueMicrotask(f); return 1; }, clearTimeout, token: 't', signedOut() {}, fetch: stalled });
  vm.runInContext(code, ctx7);
  await assert.rejects(vm.runInContext('api', ctx7)('/orders'), (e) => e.timeout === true && /tarda demasiado/.test(e.message));

  // Case 8: Retry-After is kept on a 429 and a 5xx (seconds or date), and capped
  for (const [status, h, ms] of [[429, '60', 60000], [503, '5', 5000], [429, '99999', 120000], [429, undefined, 0]]) {
    const ctx8 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: async () => ({ ok: false, status, headers: { get: (n) => (n === 'retry-after' ? h ?? null : null) }, json: async () => ({}) }) });
    vm.runInContext(code, ctx8);
    await assert.rejects(vm.runInContext('api', ctx8)('/orders'), (e) => e.retryAfter === ms, `${status} ${h}`);
  }
  // Case 9: a 5xx with its own message keeps the message, is a service failure and keeps Retry-After
  const ctx9 = vm.createContext({ AbortController, setTimeout, clearTimeout, token: 't', signedOut() {}, fetch: async () => ({ ok: false, status: 503, headers: { get: (n) => (n === 'retry-after' ? '60' : null) }, json: async () => ({ error: 'Servicio temporalmente no disponible' }) }) });
  vm.runInContext(code, ctx9);
  await assert.rejects(vm.runInContext('api', ctx9)('/orders'), (e) => e.service === true && e.retryAfter === 60000 && e.message === 'Servicio temporalmente no disponible');

  assert.deepEqual(waits.filter((ms) => ms !== 8000), [25000, 35000]); // reads 25 s, writes 35 s (Lambda is 28 s: a write may still finish: the cashier rechecks before repeating)
});

// Plan visual-design-review H2 (VIS V05): money is shown with a thousands separator and always two decimals.
test('cashier.html and pay.html: pesos shows thousands separators and two decimals', () => {
  for (const [file, pick] of [['cashier', 'const pesos = '], ['pay', 'const money = ']]) {
    const html = readFileSync(new URL(`../public/${file}.html`, import.meta.url), 'utf8');
    const line = html.slice(html.indexOf(pick), html.indexOf('\n', html.indexOf(pick)));
    const pesos = vm.runInNewContext(`(${line.replace(pick, '').replace(/;\s*\/\/.*$/, '')})`);
    for (const [cents, shown] of [[125000, '$1,250.00'], [1, '$0.01'], [0, '$0.00'], [99999999, '$999,999.99'], [3050, '$30.50'], [-150, '-$1.50'], [12.4, '$0.12'], [undefined, '$0.00']]) {
      assert.equal(pesos(cents), shown, `${file} ${cents}`);
    }
  }
});

// Plan visual-design-review H4 (A02, A03, A06, A20): a visible pending state, mapped errors, and a clean address bar before anything can fail.
const signInPage = (over = {}) => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('// Sign-in:'), html.indexOf('function label('));
  const store = {}, els = {}, state = { replaced: 0, reloads: 0, calls: [] };
  const ctx = vm.createContext({ AbortController, setTimeout, clearTimeout, state,
    $: (id) => (els[id] ??= { textContent: '', disabled: false }), show() {}, refresh() {}, crypto, btoa, TextEncoder, URLSearchParams, history: { replaceState() { state.replaced++; } },
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    location: { origin: 'https://caja', search: '', assign() {}, reload: () => { state.reloads++; } },
    fetch: async (url) => { state.calls.push(url); return { ok: true, json: async () => (url === '/config' ? { authUrl: 'https://auth', clientId: 'c1' } : { access_token: 'T' }) }; }, ...over });
  vm.runInContext("let token = '';" + code, ctx);
  return { ctx, store, els, state, run: (src) => vm.runInContext(src, ctx) };
};

test('cashier.html H4: a malformed PKCE value still cleans the address bar and says the attempt expired (A20)', async () => {
  const { ctx, store, els, state, run } = signInPage();
  store.pkce = '{not json'; ctx.location.search = '?code=abc&state=x';
  await run('finishSignIn().catch(failSignIn)');
  assert.deepEqual([state.replaced, store.pkce, state.calls.length], [1, undefined, 0]);
  assert.match(els.loginerr.textContent, /caducó o se abrió en otra pestaña/);
});

test('cashier.html H4: every sign-in failure has its own fixed message and releases the buttons (A02, A03)', async () => {
  const cases = [
    ['config down', { fetch: async () => { throw new TypeError('net'); } }, null, /No pudimos conectar con el servicio de acceso/],
    ['config without authUrl', { fetch: async () => ({ ok: true, json: async () => ({}) }) }, null, /No pudimos conectar/],
    ['token rejected', { fetch: async (u) => (u === '/config' ? { ok: true, json: async () => ({ authUrl: 'https://auth', clientId: 'c' }) } : { ok: false }) }, 'ok', /rechazó la entrada/],
    ['token without access_token', { fetch: async (u) => ({ ok: true, json: async () => (u === '/config' ? { authUrl: 'https://auth', clientId: 'c' } : {}) }) }, 'ok', /rechazó la entrada/],
    ['token request lost', { fetch: async (u) => { if (u === '/config') return { ok: true, json: async () => ({ authUrl: 'https://auth', clientId: 'c' }) }; throw new TypeError('net'); } }, 'ok', /No pudimos conectar/],
  ];
  for (const [name, over, returning, expected] of cases) {
    const { ctx, store, els, run } = signInPage(over);
    if (returning) { store.pkce = JSON.stringify({ verifier: 'v', state: 's' }); ctx.location.search = '?code=abc&state=s'; await run('finishSignIn().catch(failSignIn)'); } else await run('signIn().catch(failSignIn)');
    assert.match(els.loginerr.textContent, expected, name);
    assert.deepEqual([els.entrar.disabled, els.otherAccount.disabled, els.loginStatus.textContent], [false, false, ''], name);
  }
  const blocked = signInPage({ sessionStorage: { getItem: () => null, setItem() { throw new Error('blocked'); }, removeItem() {} } });
  await blocked.run('signIn().catch(failSignIn)');
  assert.match(blocked.els.loginerr.textContent, /bloquea el almacenamiento/);
});

test('cashier.html H4: the buttons show a pending state while the exchange runs, and a failed sign-out leaves a notice (A02, A06)', async () => {
  let release; const gate = new Promise((r) => { release = r; });
  const { ctx, store, els, run } = signInPage({ fetch: async (u) => { if (u === '/config') return { ok: true, json: async () => ({ authUrl: 'https://auth', clientId: 'c' }) }; await gate; return { ok: true, json: async () => ({ access_token: 'T' }) }; } });
  store.pkce = JSON.stringify({ verifier: 'v', state: 's' }); ctx.location.search = '?code=abc&state=s';
  const done = run('finishSignIn()'); await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual([els.loginStatus.textContent, els.entrar.disabled], ['Terminando de entrar…', true]);
  release(); await done;
  assert.deepEqual([els.loginStatus.textContent, els.entrar.disabled, store.token], ['', false, 'T']);
  const bad = signInPage({ fetch: async () => { throw new TypeError('net'); } });
  const btn = { disabled: false, textContent: 'Salir' }; bad.ctx.btn = btn;
  await assert.rejects(bad.run('signOut(btn)'), { kind: 'config' });
  assert.equal(btn.textContent, 'Saliendo…');
});

test('cashier.html H4: a hung sign-in call times out, frees the buttons and says why (A02)', async () => {
  const hang = (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
  const waits = [];
  const config = signInPage({ fetch: hang, setTimeout: (f, ms) => { waits.push(ms); queueMicrotask(f); return 1; } });
  await config.run('signIn().catch(failSignIn)');
  assert.match(config.els.loginerr.textContent, /No pudimos conectar con el servicio de acceso/);
  assert.deepEqual([config.els.entrar.disabled, config.els.otherAccount.disabled, config.els.loginStatus.textContent, waits[0]], [false, false, '', 15000]);
  // the token call hangs after the body of /config arrived
  const token = signInPage({ fetch: (u, init) => (u === '/config' ? Promise.resolve({ ok: true, json: async () => ({ authUrl: 'https://auth', clientId: 'c' }) }) : hang(u, init)), setTimeout: (f) => { queueMicrotask(f); return 1; } });
  token.store.pkce = JSON.stringify({ verifier: 'v', state: 's' }); token.ctx.location.search = '?code=abc&state=s';
  await token.run('finishSignIn().catch(failSignIn)');
  assert.match(token.els.loginerr.textContent, /No pudimos conectar/);
  assert.deepEqual([token.els.entrar.disabled, token.els.loginStatus.textContent], [false, '']);
});

// Plan visual-design-review H3b: a create POST that timed out is looked up by its attempt before «Cobrar» comes back.
test('cashier.html: create() finds a charge whose POST timed out, by attempt, instead of repeating it', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('async function create('), html.indexOf('// A charge made by hand'));
  const run = async (listed) => {
    const el = () => ({ textContent: '', value: '', disabled: false });
    const els = {}, calls = []; let cleared = 0, closed = 0;
    const ctx = vm.createContext({
      $: (id) => (els[id] ??= el()), creating: false, sale: null, ver: 1, orderReadVersion: 0, orderNavigation: 0, tab: 'checkout',
      selId: null, viewing: false, pinnedOrder: null, saleMessage: null, ACTION_BUTTONS: ['cobrar'], catalogVersion: 1,
      ticketLines: () => [{ id: 'a', qty: 1 }], saveCart() {}, touch() {}, setSaleLocked() {}, paintAction() {}, gate() {}, paintCat() {},
      crypto: { randomUUID: () => 'attempt-1' }, clearTicket() { cleared++; vm.runInContext('sale = null; ver++', ctx); }, catClose() { closed++; }, refresh: async () => {}, loadCatalog: async () => {},
      creationError: () => 'No pudimos confirmar la creación', rememberCreatedOrder: (o) => o,
      api: async (route, init) => { calls.push(route + (init?.method ?? '')); if (init?.method === 'POST') throw Object.assign(new Error('slow'), { timeout: true }); return listed; },
    });
    vm.runInContext(code, ctx);
    const out = await vm.runInContext('create', ctx)('codi');
    return { out, calls, els, ctx, counts: () => [cleared, closed] };
  };
  const hit = await run([{ id: 7, attempt: 'attempt-1' }]);
  assert.deepEqual(hit.calls, ['/orders' + 'POST', '/orders']); // POST, then the lookup, never a second POST
  assert.equal(hit.out.id, 7);
  assert.match(hit.ctx.saleMessage.text, /#7 sí se creó/);
  assert.equal(hit.ctx.selId, 7);
  assert.equal(hit.ctx.viewing, true);                  // clearTicket() bumps `ver` (as touch() does): the recovered charge still opens
  assert.equal(hit.ctx.saleMessage.version, hit.ctx.ver);
  assert.equal(hit.ctx.saleMessage.recovered, true);
  const paint = html.slice(html.indexOf('function paintSaleMessage'), html.indexOf('function creationError'));
  { // the recovered notice shows inside the open charge (the action bar is hidden then), above the QR; the bar shows only the other messages
    const els = {}, $ = (id) => (els[id] ??= { textContent: '', hidden: true, className: '' });
    const c2 = vm.createContext({ $, ver: 1, token: 't', tab: 'checkout', viewing: true, saleMessage: { version: 1, text: 'El cobro #7 sí se creó. Revisa su estado; no pidas otro pago.', failed: false, recovered: true } });
    vm.runInContext(paint, c2); vm.runInContext('paintSaleMessage()', c2);
    assert.equal(els.recoveredNotice.hidden, false); assert.match(els.recoveredNotice.textContent, /no pidas otro pago/); assert.equal(els.saleNotice.hidden, true);
    vm.runInContext('viewing = false; saleMessage = { version: 1, text: "Error", failed: true }', c2); vm.runInContext('paintSaleMessage()', c2);
    assert.equal(els.recoveredNotice.hidden, true); assert.equal(els.saleNotice.hidden, false);
  }
  const markup = html.slice(html.indexOf('id="detalle"'), html.indexOf('id="qr"'));
  assert.match(markup, /id="recoveredNotice"/); // inside the detail section and before the QR image, not in the hidden action bar
  assert.deepEqual(hit.counts(), [1, 1]);               // the account is closed and the attempt dropped, so the next sale gets its own
  assert.equal(hit.ctx.sale, null);
  const miss = await run([{ id: 3, attempt: 'other' }]);
  assert.equal(miss.out, null);
  assert.equal(miss.ctx.saleMessage.failed, true); // not found: the usual warning, and the same attempt is kept for the retry
  assert.equal(miss.ctx.sale, 'attempt-1');
  assert.deepEqual(miss.counts(), [0, 0]);              // nothing found: the account stays for the retry
});

// Plan visual-design-review H3b (A09): after 8 s the banner says the answer is slow, and it clears when the call ends.
test('cashier.html: a call still waiting after 8 s raises the slow notice and clears it when it ends', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('let slowCalls'), html.indexOf('// Three tabs;'));
  const timers = {}, paints = [];
  let finish;
  const ctx = vm.createContext({
    AbortController, clearTimeout() {}, token: 't', signedOut() {}, paintDetail: () => paints.push(vm.runInContext('slowCalls', ctx)),
    setTimeout: (f, ms) => { timers[ms] = f; return ms; },
    fetch: () => new Promise((res) => { finish = () => res({ ok: true, status: 200, json: async () => ({ ok: 1 }) }); }),
  });
  vm.runInContext(code, ctx);
  const pending = vm.runInContext('api', ctx)('/orders');
  timers[8000]();                       // 8 s pass with no answer
  assert.deepEqual(paints, [1]);
  finish(); await pending;
  assert.deepEqual(paints, [1, 0]);     // the notice clears by itself
  assert.match(html, /La respuesta está tardando…/);
});

// Plan visual-design-review H3b (A12/B04): the report says when it was last updated.
test('cashier.html: the report shows its update time after a successful read', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const day = html.slice(html.indexOf('async function paintDay'), html.indexOf("$('actualizarCorte')"));
  assert.match(day, /\$\('reportUpdatedAt'\)\.textContent = 'Actualizado a las ' \+ new Date\(\)\.toLocaleTimeString\('es-MX'/); // next to the «Hoy» title (AU-07)
  assert.ok(day.indexOf('Actualizado a las') < day.indexOf('} catch'), 'only on success, never on the error path');
});

// UX T2 (AU-01): the product tile stacks the full name (never split mid-word) above its price, so the name cannot run under the price.
test('cashier.html: a long product name shows in full above its price', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /\.menu button \{[^}]*grid-template-columns:minmax\(0,1fr\);/);
  assert.match(html, /\.menu button span \{[^}]*min-width:0;[^}]*overflow-wrap:break-word/);
  assert.doesNotMatch(html, /\.menu button span \{[^}]*line-clamp/); // the full name stays readable before adding it
  assert.doesNotMatch(html, /\.menu button span \{[^}]*overflow-wrap:anywhere/);
});
