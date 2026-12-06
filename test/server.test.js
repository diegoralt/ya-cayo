import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from './helpers/pg.js';
import { nowSec, createOrder, orderView, countFailure, refundAttempt } from '../src/core.js';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createAppServer, createHandler } from '../src/server.js';

const PIN = '1234';
async function start(txs = [], { db: dada, ...opc } = {}) {
  const db = dada ?? (await newDb()).db;
  let n = 0;
  const pey = { createQr: async () => ({ id: `QR${++n}`, qrString: 'cadena', qrImage: 'AAAA' }), listQrTransactions: async (qrId) => (typeof txs === 'function' ? txs(qrId) : txs) };
  const srv = createAppServer({ db, pey, secret: 'x', pin: PIN, holder: 'Titular de prueba', chargeMode: 'live', ...opc });
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const f = async (route, { pin = PIN, headers = {}, ...init } = {}) => {
    const r = await fetch(base + route, { ...init, headers: { 'x-pin': pin, 'content-type': 'application/json', ...headers } });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const create = (amount = 0.01, extra = {}) => f('/api/orders', { method: 'POST', body: JSON.stringify({ concept: 't', amount, ...extra }) });
  return { db, srv, f, create, close: () => srv.close() };
}

test('no PIN or a wrong PIN: 401 on all cashier routes', async () => {
  const s = await start();
  for (const route of ['/api/orders', '/api/metrics']) for (const pin of ['', 'mal']) assert.equal((await s.f(route, { pin })).status, 401);
  assert.equal((await s.f('/api/orders', { method: 'POST', pin: 'mal', body: '{}' })).status, 401);
  s.close();
});

test('PIN: after 10 failures it blocks with 429 even with the correct PIN', async () => {
  const s = await start();
  for (let i = 0; i < 10; i++) assert.equal((await s.f('/api/metrics', { pin: 'mal' })).status, 401);
  assert.equal((await s.f('/api/metrics', { pin: 'mal' })).status, 429);
  assert.equal((await s.f('/api/metrics')).status, 429);
  s.close();
});

test('$50 cap, invalid amount and max 3 live charges', async () => {
  const s = await start();
  assert.equal((await s.create(50.01)).status, 400);
  assert.equal((await s.create(0)).status, 400);
  assert.equal((await s.create(50)).status, 201);
  assert.equal((await s.create()).status, 201);
  assert.equal((await s.create()).status, 201);
  assert.equal((await s.create()).status, 409);
  s.close();
});

test('the payer sees their charge by token without a PIN and without transactions or internal ids', async () => {
  const s = await start();
  const { body: o } = await s.create(1);
  const r = await fetch(`${s.srv.address() && `http://127.0.0.1:${s.srv.address().port}`}/api/payment/${o.token}`);
  const p = await r.json();
  assert.equal(p.holder, 'Titular de prueba');
  assert.equal(p.amountCents, 100);
  assert.equal(p.transactions, undefined);
  assert.equal(p.id, undefined);
  assert.equal(p.qr_id, undefined);
  assert.equal((await fetch(`http://127.0.0.1:${s.srv.address().port}/api/payment/${o.id}`)).status, 404); // the numeric id does not work
  s.close();
});

test('«card or cash» only records and measures acceptance; it creates no charge', async () => {
  const s = await start();
  await s.create(1);
  assert.equal((await s.create(1, { method: 'other' })).body.recorded, true);
  assert.equal((await s.f('/api/orders')).body.length, 1);
  assert.deepEqual((await s.f('/api/metrics')).body.codiAcceptance, { codi: 1, other: 1 });
  s.close();
});

test('flow: payment confirmed by reconciliation, deliver once, metrics with paid_at', async () => {
  const s = await start([{ id: 'T1', status: 'PAID', amountCents: 100, currency: 'MXN', datePaid: nowSec() + 2 }]);
  const { body: o } = await s.create(1);
  assert.equal((await s.f(`/api/orders/${o.id}/deliver`, { method: 'POST' })).body.ok, false); // still pending
  assert.equal((await s.f(`/api/orders/${o.id}/reconcile`, { method: 'POST' })).body.order.status, 'paid');
  assert.equal((await s.f(`/api/orders/${o.id}/deliver`, { method: 'POST' })).body.ok, true);
  assert.equal((await s.f(`/api/orders/${o.id}/deliver`, { method: 'POST' })).body.ok, false);
  const m = (await s.f('/api/metrics')).body;
  assert.equal(m.delivered, 1);
  assert.equal(m.maxDeliveriesPerOrder, 1);
  assert.equal(m.avoidedFeeCents, 3); // 3% of 100 cents
  assert.ok(m.chargeSeconds >= 0);
  assert.ok((await s.db`SELECT paid_at FROM orders`)[0].paid_at);
  s.close();
});

test('pey error: generic 502 without leaking detail and without leaving an order', async () => {
  const s = await start();
  s.srv.close();
  const { db } = await newDb();
  const srv = createAppServer({ db, pey: { createQr: async () => { throw new Error('secreto-interno'); } }, secret: 'x', pin: PIN });
  await new Promise((r) => srv.listen(0, r));
  const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/orders`, { method: 'POST', headers: { 'x-pin': PIN }, body: JSON.stringify({ concept: 't', amount: 1 }) });
  assert.equal(r.status, 502);
  assert.ok(!(await r.text()).includes('secreto-interno'));
  assert.equal((await db`SELECT COUNT(*) n FROM orders`)[0].n, 0);
  srv.close();
});

test('cashier and payer pages are served; files outside the two routes are not', async () => {
  const s = await start();
  const b = `http://127.0.0.1:${s.srv.address().port}`;
  assert.equal((await fetch(b + '/')).status, 200);
  assert.equal((await fetch(b + '/pay/abc')).status, 200);
  const vj = await fetch(b + '/voice.js');
  assert.equal(vj.status, 200); assert.match(vj.headers.get('content-type'), /javascript/); // the voice logic is a static module
  assert.equal((await fetch(b + '/pagar/abc')).status, 404); // the Spanish route is gone
  for (const r of ['/mockup.html', '/public/mockup.html', '/maqueta.html', '/cashier.html', '/pay.html']) assert.equal((await fetch(b + r)).status, 404, r);
  for (const r of ['/.env', '/package.json', '/ya-cayo.sqlite', '/../.env']) assert.equal((await fetch(b + r)).status, 404);
  s.close();
});

test('security headers on cashier, payer and API', async () => {
  const s = await start();
  for (const route of ['/', '/pay/abc', '/api/orders', '/health', '/nada']) {
    const r = await fetch(`http://127.0.0.1:${s.srv.address().port}${route}`);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff', route);
    assert.equal(r.headers.get('x-frame-options'), 'DENY', route);
    assert.equal(r.headers.get('cache-control'), 'no-store', route);
    assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/, route);
  }
  s.close();
});

test('the list GET and the payer GET reconcile: a payment without a webhook is confirmed on read', async () => {
  const pago = [{ id: 'T1', status: 'PAID', amountCents: 100, currency: 'MXN', datePaid: nowSec() + 2 }];
  const a = await start(pago);
  const { body: o1 } = await a.create(1);
  const list = (await a.f('/api/orders')).body;
  assert.equal(list.find((x) => x.id === o1.id).status, 'paid'); // cashier list
  a.close();
  const b = await start(pago);
  const { body: o2 } = await b.create(1);
  const r = await fetch(`http://127.0.0.1:${b.srv.address().port}/api/payment/${o2.token}`); // payer page, no PIN
  assert.equal((await r.json()).status, 'paid');
  b.close();
});

test('no background process: the reconciliation module no longer schedules timers', async () => {
  const mod = await import('../src/reconciliation.js');
  assert.equal(mod.startPolling, undefined);
});

test('retry of the same attempt over HTTP: same order and same QR, without duplicating or counting another live charge', async () => {
  const s = await start();
  const a = await s.create(1, { attempt: 'attempt-http-1' });
  const b = await s.create(1, { attempt: 'attempt-http-1' });
  assert.equal(a.status, 201);
  assert.equal(b.body.id, a.body.id);
  assert.equal(b.body.qr_id, a.body.qr_id);
  assert.equal((await s.f('/api/orders')).body.length, 1);
  for (const i of ['x-attempt-2', 'x-attempt-3']) await s.create(1, { attempt: i });
  assert.equal((await s.create(1, { attempt: 'attempt-http-1' })).body.id, a.body.id); // with 3 live, the retry is not rejected
  assert.equal((await s.create(1, { attempt: 'otro-attempt-4' })).status, 409);
  s.close();
});

test('4 simultaneous POSTs with different attempts: at most 3 live (atomic quota in the DB)', async () => {
  const s = await start();
  const r = await Promise.all([1, 2, 3, 4].map((i) => s.create(1, { attempt: `simultaneo-${i}` })));
  assert.deepEqual(r.map((x) => x.status).sort(), [201, 201, 201, 409]);
  assert.equal((await s.f('/api/orders')).body.length, 3);
  s.close();
});

test('PIN: the counter lives in the DB; two instances share it and a forged header does not evade the limit', async () => {
  const { db, openConn } = await newDb();
  const a = await start([], { db }), b = await start([], { db: openConn() });
  for (let i = 0; i < 5; i++) {
    assert.equal((await a.f('/api/metrics', { pin: 'mal', headers: { 'x-vercel-forwarded-for': `9.9.9.${i}` } })).status, 401);
    assert.equal((await b.f('/api/metrics', { pin: 'mal', headers: { 'x-forwarded-for': `8.8.8.${i}` } })).status, 401);
  }
  const r = await b.f('/api/metrics'); // onVercel=false: the header is ignored and it is the same IP
  assert.equal(r.status, 429);
  assert.equal((await a.f('/api/metrics')).status, 429);
  a.close(); b.close();
});

test('PIN on Vercel: the limit is per IP from the Vercel header, not global', async () => {
  const s = await start([], { onVercel: true });
  const h = (ip) => ({ 'x-vercel-forwarded-for': ip });
  for (let i = 0; i < 10; i++) await s.f('/api/metrics', { pin: 'mal', headers: h('1.1.1.1') });
  assert.equal((await s.f('/api/metrics', { headers: h('1.1.1.1') })).status, 429);
  assert.equal((await s.f('/api/metrics', { headers: h('2.2.2.2') })).status, 200);
  s.close();
});

test('createHandler works without its own server (as on Vercel) and does not serve pages; vercel.json routes them', async () => {
  const { db } = await newDb();
  const srv = createServer(createHandler({ db, pey: {}, secret: 'x', pin: PIN }));
  await new Promise((r) => srv.listen(0, r));
  const b = `http://127.0.0.1:${srv.address().port}`;
  assert.equal((await fetch(b + '/health')).status, 200);
  assert.equal((await fetch(b + '/api/orders')).status, 401);
  assert.equal((await fetch(b + '/')).status, 404); // the pages are static on Vercel
  srv.close();
  const v = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const destino = Object.fromEntries(v.rewrites.map((r) => [r.source, r.destination]));
  assert.deepEqual(destino, { '/': '/cashier.html', '/pay/:token': '/pay.html', '/api/:path*': '/api/index', '/webhook': '/api/index', '/health': '/api/index' });
  assert.ok(v.headers[0].headers.some((h) => h.key === 'content-security-policy'));
  assert.equal(readFileSync('.vercelignore', 'utf8').trim(), 'public/mockup.html'); // the mockup is never published
});

test('the list also reconciles orders older than the 20 shown, while they are still in the window', async () => {
  const s = await start((qr) => (qr === 'Q1' ? [{ id: 'T1', status: 'PAID', amountCents: 100, currency: 'MXN', datePaid: nowSec() + 2 }] : [])); // only the old one's QR has a payment
  let k = 0;
  const p = { createQr: async () => ({ id: `Q${++k}` }) };
  const { id: old } = await createOrder(s.db, p, { concept: 'old', amountCents: 100 }); // the only one matching the payment
  for (let i = 0; i < 21; i++) await createOrder(s.db, p, { concept: `t${i}`, amountCents: 1 });
  for (let i = 0; i < 5; i++) await s.f('/api/orders'); // 22 candidates, 5 per read
  assert.equal((await orderView(s.db, old)).status, 'paid'); // it fell outside the 20 shown
  s.close();
});

async function stuckAttempt(db) {
  const t = nowSec();
  await db`INSERT INTO orders(concept, amount_cents, created_at, expires_at, token, attempt, creating_since) VALUES ('t', 100, ${t - 100}, ${t + 260}, 'tok-stuck', 'stuck-attempt-1', ${t - 100})`;
}

test('stuck attempt (no qr_id): counts as a live charge and its retry completes without exceeding the cap', async () => {
  const s = await start();
  await stuckAttempt(s.db);
  for (const i of ['v-attempt-1', 'v-attempt-2']) assert.equal((await s.create(1, { attempt: i })).status, 201);
  assert.equal((await s.create(1, { attempt: 'v-attempt-3' })).status, 409); // 2 + the stuck one = 3
  await s.db`UPDATE orders SET creating_since = creating_since - 100 WHERE attempt='stuck-attempt-1'`; // past the takeover timeout
  assert.equal((await s.create(1, { attempt: 'stuck-attempt-1' })).status, 201);
  assert.equal((await s.db`SELECT count(*) n FROM orders WHERE qr_id IS NOT NULL`)[0].n, 3);
  s.close();
});

test('stuck and already expired attempt: it does not count, and its retry with the quota full gets 409 without reviving it', async () => {
  const s = await start();
  const t = nowSec();
  await s.db`INSERT INTO orders(concept, amount_cents, created_at, expires_at, token, attempt, creating_since) VALUES ('t', 100, ${t - 900}, ${t - 500}, 'tok-exp', 'expired-attempt-1', ${t - 900})`;
  for (const i of ['w-attempt-1', 'w-attempt-2', 'w-attempt-3']) assert.equal((await s.create(1, { attempt: i })).status, 201);
  assert.equal((await s.create(1, { attempt: 'expired-attempt-1' })).status, 409);
  assert.equal((await s.db`SELECT count(*) n FROM orders WHERE qr_id IS NOT NULL`)[0].n, 3);
  assert.ok((await s.db`SELECT expires_at FROM orders WHERE attempt='expired-attempt-1'`)[0].expires_at < t);
  s.close();
});

test('PIN: a burst of 20 simultaneous bad attempts: 10 get 401 and 10 get 429', async () => {
  const s = await start();
  const r = await Promise.all(Array.from({ length: 20 }, () => s.f('/api/metrics', { pin: 'mal' })));
  assert.equal(r.filter((x) => x.status === 401).length, 10);
  assert.equal(r.filter((x) => x.status === 429).length, 10);
  s.close();
});

test('PIN: concurrent successes after 9 failures do not pin the counter; rejected ones release their reservation', async () => {
  const s = await start();
  for (let i = 0; i < 9; i++) assert.equal((await s.f('/api/metrics', { pin: 'mal' })).status, 401);
  const r = await Promise.all(Array.from({ length: 5 }, () => s.f('/api/metrics')));
  assert.ok(r.every((x) => x.status === 200 || x.status === 429));
  assert.equal(Number((await s.db`SELECT value FROM limits WHERE key LIKE 'pin:%'`)[0].value), 9);
  assert.equal((await s.f('/api/metrics')).status, 200);
  assert.equal((await s.f('/api/metrics', { pin: 'mal' })).status, 401); // the 10th failure still counts
  for (let i = 0; i < 3; i++) assert.equal((await s.f('/api/metrics', { pin: 'mal' })).status, 429);
  assert.equal(Number((await s.db`SELECT value FROM limits WHERE key LIKE 'pin:%'`)[0].value), 10);
  s.close();
});

test('refundAttempt only subtracts in the window that issued the reservation', async () => {
  const { db } = await newDb();
  const a = await countFailure(db, 'ip-x', 60, 100); // window 1: expires at 160
  const b = await countFailure(db, 'ip-x', 60, 160); // window 2 (resets): n=1, expires at 220
  assert.equal(b.n, 1);
  await refundAttempt(db, 'ip-x', a.until); // late refund from window 1: must not touch window 2
  assert.equal((await countFailure(db, 'ip-x', 60, 161)).n, 2);
  await refundAttempt(db, 'ip-x', b.until);
  assert.equal((await countFailure(db, 'ip-x', 60, 162)).n, 2);
});

test('a good PIN consumes no attempts: more than 10 successes in a row do not block', async () => {
  const s = await start();
  for (let i = 0; i < 15; i++) assert.equal((await s.f('/api/metrics')).status, 200);
  s.close();
});

test('body already consumed by the runtime (Vercel helpers): explicit 500, never an accepted empty body', async () => {
  const { db } = await newDb();
  const h = createHandler({ db, pey: {}, secret: 'x', pin: PIN });
  const srv = createServer((req, res) => { req.body = {}; return h(req, res); }); // simulates a populated req.body
  await new Promise((r) => srv.listen(0, r));
  const b = `http://127.0.0.1:${srv.address().port}`;
  const post = (route, body) => fetch(b + route, { method: 'POST', headers: { 'x-pin': PIN, 'content-type': 'application/json' }, body });
  assert.equal((await post('/webhook', '{"a":1}')).status, 500);
  assert.equal((await post('/api/orders', JSON.stringify({ concept: 't', amount: 1 }))).status, 500);
  assert.equal((await db`SELECT count(*) n FROM orders`)[0].n, 0);
  assert.equal((await db`SELECT count(*) n FROM events`)[0].n, 0);
  srv.close();
});

test('cashier.html: proposals come from POST /api/agent; no rules engine left in the browser', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /api\('\/agent'/);
  assert.doesNotMatch(html, /function propose\(|const NUM|new RegExp/);
  assert.match(html, /blocked = p\.incomplete/); // doubts block «Cobrar» until confirmed
});

test('cashier.html issues /pay/ links (not the old /pagar/ ones)', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /\.href = '\/pay\/' \+ o\.token/);
  assert.match(html, /location\.origin \+ '\/pay\/' \+ o\.token/);
  assert.doesNotMatch(html, /\/pagar\//);
});

// H1 (agente v2): catalog tickets by lines; the amount never comes from the client.
const lines = (l, extra = {}) => ({ method: 'POST', body: JSON.stringify({ lines: l, ...extra }) });

test('GET /api/catalog: requires the PIN and reports items, mode and cap', async () => {
  const s = await start();
  assert.equal((await s.f('/api/catalog', { pin: '' })).status, 401);
  const { status, body } = await s.f('/api/catalog');
  assert.equal(status, 200);
  assert.equal(body.chargeMode, 'live');
  assert.equal(body.capCents, 5000);
  assert.ok(body.items.some((i) => i.id === 'cafe' && i.priceCents === 3000));
  s.close();
});

test('lines: tampered amount, concept or price do not change the QR; it charges the catalog amount', async () => {
  let sent;
  const pey = { createQr: async (q) => { sent = q; return { id: 'QRL', qrString: 's', qrImage: 'A' }; }, listQrTransactions: async () => [] };
  const s = await start([], { pey });
  const r = await s.f('/api/orders', lines([{ id: 'cafe', qty: 1, priceCents: 1 }], { amount: 999, concept: 'regalo' }));
  assert.equal(r.status, 201);
  assert.equal(r.body.amount_cents, 3000);
  assert.equal(r.body.concept, '1 café');
  assert.deepEqual([sent.amountCents, sent.concept], [3000, '1 café']); // what pey receives
  s.close();
});

test('lines over the cap in «live»: 400 without creating anything (never truncated)', async () => {
  const s = await start();
  const r = await s.f('/api/orders', lines([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }]));
  assert.equal(r.status, 400);
  assert.equal((await s.db`SELECT count(*) n FROM orders`)[0].n, 0);
  s.close();
});

test('«test» mode (and no mode at all): the demo phrase charges $0.01 with the catalog concept; manual too', async () => {
  for (const chargeMode of ['test', undefined]) {
    const s = await start([], { chargeMode });
    const r = await s.f('/api/orders', lines([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }]));
    assert.equal(r.status, 201);
    assert.equal(r.body.amount_cents, 1);
    assert.equal(r.body.concept, '2 cafés, 1 pan dulce');
    assert.equal((await s.f('/api/catalog')).body.chargeMode, 'test');
    const m = await s.create(40);
    assert.equal(m.body.amount_cents, 1);
    assert.equal((await s.create(50.01)).status, 400); // the manual cap still applies to what is typed
    s.close();
  }
});

test('invalid lines: 400 and never downgraded to a manual charge, even with concept and amount present', async () => {
  const s = await start();
  for (const l of [[], [{ id: 'pizza', qty: 1 }], [{ id: 'cafe', qty: 1 }, { id: 'cafe', qty: 1 }], [{ id: 'cafe', qty: 0 }], [{ id: 'cafe', qty: 21 }], 'cafe', null]) {
    const r = await s.f('/api/orders', lines(l, { concept: 'manual', amount: 1 }));
    assert.equal(r.status, 400, JSON.stringify(l));
  }
  assert.equal((await s.db`SELECT count(*) n FROM orders`)[0].n, 0);
  assert.equal((await s.db`SELECT count(*) n FROM records`)[0].n, 0);
  s.close();
});

test('lines with method «other»: records the list total without creating a charge', async () => {
  const s = await start();
  const r = await s.f('/api/orders', lines([{ id: 'cafe', qty: 1 }], { method: 'other', amount: 999 }));
  assert.equal(r.status, 201);
  assert.equal(r.body.recorded, true);
  assert.equal((await s.db`SELECT count(*) n FROM orders`)[0].n, 0);
  const [rec] = await s.db`SELECT concept, amount_cents FROM records`;
  assert.deepEqual({ ...rec }, { concept: '1 café', amount_cents: 3000 });
  s.close();
});

test('cashier.html: no menu, prices or amount math in the browser; it sends lines', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /const MENU/);
  assert.doesNotMatch(html, /Math\.min\(total/);
  assert.doesNotMatch(html, /id="demo"/);
  assert.match(html, /api\('\/catalog'\)/);
  assert.match(html, /lines: ticketLines\(\)/);
});

// H4: the cashier says honestly where the ticket came from; a late response never overwrites an edited ticket.
test('GET /api/catalog tells the UI whether the agent has AI (and which model), never the key or the budget', async () => {
  const s = await start([], { agentOpts: { config: { apiKey: 'k-for-test-only', model: 'm/x', dailyBudget: 5, maxCall: 1 } } });
  const { body } = await s.f('/api/catalog');
  assert.deepEqual(body.agent, { ai: true, model: 'm/x' });
  assert.doesNotMatch(JSON.stringify(body), /k-for-test-only|dailyBudget|maxCall/);
  s.close();
  const s2 = await start([], { agentOpts: { config: {} } });
  assert.deepEqual((await s2.f('/api/catalog')).body.agent, { ai: false, model: null });
  s2.close();
});

test('cashier.html: label from the server notice, OpenRouter warning, version token, text-only rendering', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /notice = p\.notice/);
  assert.match(html, /OpenRouter recibe el texto/);
  assert.match(html, /mine !== ver/);
  assert.match(html, /edit\(\); qty\[i\.id\]/); // editing a line invalidates the pending proposal
  assert.doesNotMatch(html, /innerHTML\s*=\s*[^'\s]|insertAdjacentHTML|outerHTML/); // only `innerHTML = ''` (clearing) is allowed
});

test('cashier.html: editing a complete proposal blocks «Cobrar» until it is confirmed again (Codex in PR #19)', () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  // Runs the page's own ticket state and gate in a sandbox with stub buttons.
  const code = html.slice(html.indexOf('let agentInfo'), html.indexOf('function paintAgent'));
  const els = {}, $ = (id) => (els[id] ??= { disabled: false, textContent: '' });
  const run = (src) => vm.runInContext(src, ctx), ctx = vm.createContext({ $ });
  run(code + ';globalThis.s = { edit, gate, set: (v) => { proposed = v.proposed; blocked = v.blocked; doubts = v.doubts; }, get blocked() { return blocked; }, get doubts() { return doubts; } };');
  run('s.set({ proposed: true, blocked: false, doubts: [] }); s.gate();');
  assert.equal($('cobrar').disabled, false); // a complete proposal can be charged
  run('s.edit(); s.gate();');
  assert.equal(run('s.blocked'), true);
  assert.equal($('cobrar').disabled, true);
  assert.equal($('otro').disabled, true);
  assert.equal(run('s.doubts.length'), 1); // the box with «Confirmar ticket» says why
  run('s.set({ proposed: false, blocked: false, doubts: [] }); s.edit(); s.gate();'); // a ticket built by hand needs no confirmation
  assert.equal($('cobrar').disabled, false);
});
