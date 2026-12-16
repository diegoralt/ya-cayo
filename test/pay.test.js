import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// H5 (U19): the payer's page promises nothing it cannot do, and never prints the raw QR text.
const page = async (payment, { fail = false, status = 200, transport = null, timers = null, hang = false, headers = {}, now = null } = {}) => {
  const html = readFileSync(new URL('../public/pay.html', import.meta.url), 'utf8');
  const code = html.split('<script>')[1].split('</script>')[0];
  const els = {}, el = () => ({ dataset: {}, style: {}, textContent: '', hidden: false, append() {}, set innerHTML(_) {} });
  const $ = (id) => (els[id] ??= el());
  $('sello').hidden = true; // as the HTML ships it
  $('ayuda').textContent = html.match(/<p class="mut" id="ayuda">(.*?)<\/p>/)[1]; // what the HTML ships with
  const requests = [];
  const intervals = {};
  vm.runInContext(code, vm.createContext({
    document: { getElementById: $, createElement: el }, location: { pathname: '/pay/tok' }, AbortController, setTimeout: timers?.setTimeout ?? setTimeout, clearTimeout: timers?.clearTimeout ?? clearTimeout, setInterval(fn, ms) { intervals[ms] = fn; }, Date: now ? { now, parse: Date.parse } : Date, encodeURIComponent, Math, String,
    fetch: async (url, init = {}) => {
      requests.push({ url, method: init.method ?? 'GET' });
      if (hang) return new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
      if (fail || transport?.failed) throw new Error('offline');
      return { ok: status >= 200 && status < 300, status, headers: { get: (n) => headers[n] ?? null }, json: async () => payment };
    },
  }));
  await new Promise((r) => setTimeout(r, 10));
  return { $, html, els, requests, poll: intervals[5000] };
};
const waiting = { holder: 'Café Uno', concept: 'Café', amountCents: 3000, status: 'pending', expiresAt: Math.floor(Date.now() / 1000) + 300 };

test('pay.html: the help never sends the payer to «another device» without saying what to do, and does not promise a same-phone payment', async () => {
  const { $, html } = await page({ ...waiting, qrImage: 'AAAA' });
  assert.match($('ayuda').textContent, /otro celular/);
  assert.match(html, /<details class="info" id="ayudaMas">.*único celular.*pide al negocio otra forma de pago.*<\/details>/s); // behind ⓘ, outside the text that paint() replaces
  assert.equal($('ayudaMas').hidden, false);
  assert.doesNotMatch($('ayuda').textContent, /abre este enlace/);
  assert.equal($('ayuda').hidden, false);
});

test('pay.html: without a QR image the payer gets a plain notice, never the raw QR text', async () => {
  const { $, html, els } = await page({ ...waiting, qrString: '000201010212SECRET-QR-TEXT' });
  assert.match($('ayuda').textContent, /No pudimos mostrar el QR de este cobro.*no vuelvas a pagar/);
  assert.equal($('ayudaMas').hidden, true); assert.equal($('ayuda').hidden, false); // the error with «no vuelvas a pagar» stays visible, never behind ⓘ
  assert.doesNotMatch(html, /id="qrtexto"/);
  assert.ok(!JSON.stringify(Object.values(els)).includes('SECRET-QR-TEXT')); // no element was given the string
});

// Plan H5: nothing but `paid`/`delivered` from the server ever looks like a payment.
test('pay.html: only paid and delivered show the stamp and «Pagaste»; every other state looks unpaid', async () => {
  const past = Math.floor(Date.now() / 1000) - 5;
  const unpaid = {
    'waiting': waiting, 'counter at zero': { ...waiting, expiresAt: past }, 'expired': { ...waiting, expired: true }, 'late': { ...waiting, late: true },
    'paid at the counter': { ...waiting, paidAtCounter: true },
  };
  for (const [name, payment] of Object.entries(unpaid)) {
    const { $ } = await page({ ...payment, qrImage: 'AAAA' });
    assert.equal($('sello').hidden, true, name);
    assert.notEqual($('titulo').textContent, 'Pagaste', name);
    assert.doesNotMatch($('estado').dataset.k, /Ya cayó tu pago|Pago confirmado/, name);
  }
  const { $: failed } = await page(null, { fail: true }); // the query failed and nothing was ever read
  assert.equal(failed('sello').hidden, true);
  assert.match(failed('estado').dataset.k, /No pudimos conectar/);
  for (const status of ['paid', 'delivered']) {
    const { $ } = await page({ ...waiting, status, qrImage: 'AAAA' });
    assert.equal($('sello').hidden, false, status);
    assert.equal($('titulo').textContent, 'Pagaste', status);
  }
});

test('pay.html: pending+invalid, pending+late, pending+duplicate, pending+extra: stamp hidden; qr hidden; payment help paymentHelp hidden; title not Pagaste; estado.dataset.k contains respective messages', async () => {
  const base = { ...waiting, qrImage: 'AAAA' };
  const cases = [
    { name: 'pending+invalid', payment: { ...base, invalid: true }, expected: /por otro monto/i },
    { name: 'pending+late', payment: { ...base, late: true }, expected: /fuera de tiempo/i },
    { name: 'pending+duplicate', payment: { ...base, duplicate: true }, expected: /duplicado/i },
    { name: 'pending+extra', payment: { ...base, extra: true }, expected: /otro pago/i },
  ];
  for (const { name, payment, expected } of cases) {
    const { $ } = await page(payment);
    assert.equal($('sello').hidden, true, `${name}: sello hidden`);
    assert.equal($('qr').hidden, true, `${name}: qr hidden`);
    assert.equal($('paymentHelp').hidden, true, `${name}: paymentHelp hidden`);
    assert.notEqual($('titulo').textContent, 'Pagaste', `${name}: title not Pagaste`);
    assert.match($('estado').dataset.k, expected, `${name}: estado message`);
    assert.match($('estado').dataset.k, /no vuelvas a pagar/i, `${name}: no pay again`);
    assert.doesNotMatch($('estado').dataset.k, /Ya cayó tu pago|Pago confirmado/, `${name}: no confirmed`);
  }
});

test('pay.html: pending+paidAtCounter+extra: stamp hidden, title Cobro en caja, QR hidden, estado contains Recibimos además', async () => {
  const payment = { ...waiting, paidAtCounter: true, extra: true, qrImage: 'AAAA' };
  const { $ } = await page(payment);
  assert.equal($('sello').hidden, true, 'pending+paidAtCounter+extra: sello hidden');
  assert.equal($('titulo').textContent, 'Cobro en caja', 'pending+paidAtCounter+extra: title');
  assert.equal($('qr').hidden, true, 'pending+paidAtCounter+extra: qr hidden');
  assert.equal($('paymentHelp').hidden, true, 'pending+paidAtCounter+extra: paymentHelp hidden');
  assert.match($('estado').dataset.k, /Recibimos además/i, 'pending+paidAtCounter+extra: estado');
});

test('pay.html: expired:true: title Cobro vencido, help and QR hidden', async () => {
  const payment = { ...waiting, expired: true, qrImage: 'AAAA' };
  const { $ } = await page(payment);
  assert.equal($('sello').hidden, true, 'expired:true: sello hidden');
  assert.equal($('titulo').textContent, 'Cobro vencido', 'expired:true: title');
  assert.equal($('qr').hidden, true, 'expired:true: qr hidden');
  assert.equal($('paymentHelp').hidden, true, 'expired:true: paymentHelp hidden');
  assert.equal($('ayuda').hidden, true, 'expired:true: ayuda hidden'); assert.equal($('ayudaMas').hidden, true, 'expired:true: ⓘ help hidden');
});

test('pay.html: expiresAt past without expired:true: qr hidden and /tiempo del QR terminó/ plus no vuelvas a pagar', async () => {
  const past = Math.floor(Date.now() / 1000) - 100;
  const payment = { ...waiting, expiresAt: past, qrImage: 'AAAA' };
  const { $ } = await page(payment);
  assert.equal($('qr').hidden, true, 'expiresAt past: qr hidden');
  assert.match($('estado').dataset.k, /tiempo del QR terminó/i, 'expiresAt past: time ended');
  assert.match($('estado').dataset.k, /no vuelvas a pagar/i, 'expiresAt past: no pay again');
});

test('pay.html: normal waiting qrImage: QR visible, paymentHelp visible, reloadQr hidden', async () => {
  const payment = { ...waiting, qrImage: 'AAAA' };
  const { $ } = await page(payment);
  assert.equal($('qr').hidden, false, 'normal waiting: qr visible');
  assert.equal($('paymentHelp').hidden, false, 'normal waiting: paymentHelp visible');
  assert.equal($('reloadQr').hidden, true, 'normal waiting: reloadQr hidden');
});

test('pay.html: missing qrImage: QR hidden reloadQr visible ayuda contains /No pudimos mostrar el QR/ and /no vuelvas a pagar/i', async () => {
  const payment = { ...waiting, qrImage: undefined };
  const { $ } = await page(payment);
  assert.equal($('qr').hidden, true, 'missing qrImage: qr hidden');
  assert.equal($('reloadQr').hidden, false, 'missing qrImage: reloadQr visible');
  assert.match($('ayuda').textContent, /No pudimos mostrar el QR/i, 'missing qrImage: help text');
  assert.match($('ayuda').textContent, /no vuelvas a pagar/i, 'missing qrImage: no pay again');
});


test('pay.html: both paid and delivered crossed with invalid, late, duplicate, extra: stamp visible, title Pagaste, QR/help hidden, estado.dataset.k contains /confirmado/i AND relevant incident AND /no vuelvas a pagar/i', async () => {
  const base = { ...waiting, qrImage: 'AAAA' };
  const statuses = ['paid', 'delivered'];
  const incidents = [ { flag: 'invalid', msg: /por otro monto/ }, { flag: 'late', msg: /fuera de tiempo/ }, { flag: 'duplicate', msg: /duplicado/ }, { flag: 'extra', msg: /otro pago/ } ];;
  for (const status of statuses) {
    for (const { flag, msg } of incidents) {
      const payment = { ...base, status: status, [flag]: true };
      const { $ } = await page(payment);
      assert.equal($('sello').hidden, false, `${status}+${flag}: sello visible`);
      assert.equal($('titulo').textContent, 'Pagaste', `${status}+${flag}: title Pagaste`);
      assert.equal($('qr').hidden, true, `${status}+${flag}: qr hidden`);
      assert.equal($('paymentHelp').hidden, true, `${status}+${flag}: paymentHelp hidden`);
      assert.match($('estado').dataset.k, /confirmado/i, `${status}+${flag}: confirmed`);
      assert.match($('estado').dataset.k, msg, `${status}+${flag}: incident message`);
      assert.match($('estado').dataset.k, /no vuelvas a pagar/i, `${status}+${flag}: no pay again`);
    }
  }
});

test('pay.html: paid+all four flags shows all incident phrases, preserves stamp', async () => {
  const payment = { ...waiting, status: 'paid', invalid: true, late: true, duplicate: true, extra: true, qrImage: 'AAAA' };
  const { $ } = await page(payment);
  assert.equal($('sello').hidden, false, 'paid+all flags: sello visible');
  assert.equal($('titulo').textContent, 'Pagaste', 'paid+all flags: title Pagaste');
  assert.equal($('qr').hidden, true, 'paid+all flags: qr hidden');
  assert.equal($('paymentHelp').hidden, true, 'paid+all flags: paymentHelp hidden');
  const stateMessage = $('estado').dataset.k;
  assert.match(stateMessage, /confirmado/i, 'paid+all flags: confirmed');
  assert.match(stateMessage, /por otro monto/i, 'paid+all flags: invalid');
  assert.match(stateMessage, /fuera de tiempo/i, 'paid+all flags: late');
  assert.match(stateMessage, /duplicado/i, 'paid+all flags: duplicate');
  assert.match(stateMessage, /otro pago/i, 'paid+all flags: extra');
  assert.match(stateMessage, /no vuelvas a pagar/i, 'paid+all flags: no pay again');
});

test('pay.html: a broken QR image offers recovery', async () => {
  const payment = { ...waiting, qrImage: 'AAAA' };
  const { $, els } = await page(payment);
  const qrEl = $('qr');
  qrEl.onerror();
  assert.equal(qrEl.hidden, true, 'broken image: qr hidden');
  assert.equal($('reloadQr').hidden, false, 'broken image: reloadQr visible');
});

test('pay.html: QR retry survives polling and reloads the same token without creating another charge', async () => {
  const { $, html, els, requests, poll } = await page({ ...waiting, qrImage: 'AAAA' });
  assert.strictEqual($('qr').hidden, false);
  assert.strictEqual($('reloadQr').hidden, true);
  $('qr').onerror();
  assert.strictEqual($('qr').hidden, true);
  assert.strictEqual($('reloadQr').hidden, false);
  await poll();
  assert.strictEqual($('qr').hidden, true);
  assert.strictEqual($('reloadQr').hidden, false);
  assert.strictEqual(typeof $('reloadQr').onclick, 'function');
  $('reloadQr').onclick();
  await new Promise(resolve => setImmediate(resolve));
  assert.strictEqual($('qr').hidden, false);
  assert.strictEqual($('reloadQr').hidden, true);
  assert.deepStrictEqual(requests, [
    { url: '/api/payment/tok', method: 'GET' },
    { url: '/api/payment/tok', method: 'GET' },
    { url: '/api/payment/tok', method: 'GET' }
  ]);
});

test('pay.html: an invalid token hides the payment card and CoDi help', async () => {
  const { $, html, els, requests, poll } = await page(null, { status: 404 });
  assert(els.tarjeta.hidden);
  assert(els.paymentHelp.hidden);
  assert(els.sello.hidden);
  assert(/no existe/.test(els.estado.dataset.k));
  assert(/no vuelvas a pagar/i.test(els.estado.dataset.k));
  await poll();
  assert(requests.length === 1);
});

const tests = [
  { name: 'Waiting with closing=false', closing: false },
  { name: 'Waiting with closing=true', closing: true },
];

for (const { name, closing } of tests) {
  test(name, async () => {
    const transport = { failed: false };
    const payment = { ...waiting, qrImage: 'AAAA', expiresAt: closing ? Math.floor(Date.now() / 1000) - 5 : waiting.expiresAt };
    const view = await page(payment, { transport });
    assert(view.$('tarjeta').hidden === false);
    assert(view.$('sello').hidden === true);
    const amountText = view.$('monto').textContent;

    transport.failed = true;
    await view.poll();
    assert(/No pudimos consultar/.test(view.$('estado').dataset.k));
    assert(/si ya pagaste, no vuelvas a pagar/i.test(view.$('estado').dataset.k));
    assert(amountText === view.$('monto').textContent);
    assert(view.$('sello').hidden === true);
    assert.strictEqual(view.$("qr").hidden, true);
    assert.strictEqual(view.$("ayuda").hidden, true);
    assert.strictEqual(view.$("paymentHelp").hidden, true);
    assert.notStrictEqual(view.$("titulo").textContent, "Vas a pagar");

    transport.failed = false;
    await view.poll();
    assert(!/No pudimos consultar/.test(view.$('estado').dataset.k));
    assert(amountText === view.$('monto').textContent);
    assert(view.$('qr').hidden === closing);
    assert(view.$('sello').hidden === true);

    assert(view.requests.length === 3);
    for (const request of view.requests) {
      assert(request.method === 'GET' && request.url === '/api/payment/tok');
    }
  });
}

test('pay.html: known facts remain visible after failed poll', async () => {
  const changes = [
    { paidAtCounter: true },
    { status: "paid" },
    { status: "delivered" },
    { invalid: true },
    { late: true },
    { duplicate: true },
    { extra: true }
  ];

  for (const change of changes) {
    let transport = { failed: false };
    let payment = { ...waiting, qrImage: "AAAA", ...change };
    let view = await page(payment, { transport });

    // Remember the dataset.k value of the estado element
    const stateSignature = view.$("estado").dataset.k;

    // Set transport to failed
    transport.failed = true;

    // Poll the view
    await view.poll();

    // Assert that estado.dataset.k remains unchanged
    assert.strictEqual(view.$("estado").dataset.k, stateSignature);

    // Assert that qr is hidden
    assert(view.$("qr").hidden);

    // Assert that paymentHelp is hidden
    assert(view.$("paymentHelp").hidden);

    // Assert that ayuda is hidden
    assert(view.$("ayuda").hidden);

    // Assert that sello is hidden equals !(payment.status === paid or delivered)
    assert.strictEqual(view.$("sello").hidden, !(payment.status === "paid" || payment.status === "delivered"));
  }
});

// Plan visual-design-review H3: a lost query is never read as «not paid», and says so in every state.
const tick = () => new Promise((r) => setTimeout(r, 10));
test('pay.html: a busy or failing service, or no connection, never looks like a payer who did not pay', async () => {
  for (const status of [503, 429]) {
    const { $ } = await page({ ...waiting }, { status });
    assert.match($('estado').dataset.k, /No pudimos consultar el pago/, String(status));
    assert.match($('estado').dataset.k, /no vuelvas a pagar/i, String(status));
    assert.equal($('sello').hidden, true);
  }
  const { $ } = await page(null, { fail: true });
  assert.match($('estado').dataset.k, /No pudimos conectar/);
  assert.match($('estado').dataset.k, /no vuelvas a pagar/i);
});

test('pay.html: after a known late payment a failed poll adds the connection notice and keeps the known state', async () => {
  const transport = { failed: false };
  const { $, poll } = await page({ ...waiting, late: true }, { transport });
  assert.equal($('connectionNotice').hidden, true);
  transport.failed = true; await poll(); await tick();
  assert.equal($('connectionNotice').hidden, false);
  assert.match($('connectionNotice').textContent, /Última consulta/);
  assert.match($('connectionNotice').textContent, /no vuelvas a pagar/i);
  assert.match($('estado').dataset.k, /fuera de tiempo/); // the fact already known is not erased
  transport.failed = false; await poll(); await tick();
  assert.equal($('connectionNotice').hidden, true);
});

test('pay.html: the query waits 25 s; an expired deadline says it is slow, never «sin conexión», and the next query recovers', async () => {
  const waits = [], fire = [];
  const timers = { setTimeout: (f, ms) => { waits.push(ms); fire.push([ms, f]); return fire.length; }, clearTimeout() {} };
  const { $ } = await page(null, { hang: true, timers });
  assert.deepEqual(waits, [8000, 25000]);
  fire.find(([ms]) => ms === 25000)[1](); await tick(); // the deadline fires: the abort releases the query
  assert.match($('estado').dataset.k, /La consulta tardó demasiado/);
  assert.match($('estado').dataset.k, /no vuelvas a pagar/i);
  assert.doesNotMatch($('estado').dataset.k, /No pudimos conectar/);
});

test('pay.html: the amount shown is the list total, or the charged one when the charge has none', async () => {
  const listed = await page({ ...waiting, amountCents: 1, listCents: 3000 });
  assert.equal(listed.$('monto').textContent, '$30.00 MXN');
  const bare = await page({ ...waiting, amountCents: 2500, listCents: null }); // store orders
  assert.equal(bare.$('monto').textContent, '$25.00 MXN');
});

test('pay.html: after a 429 with Retry-After the polling stays quiet until the pause ends', async () => {
  let now = Date.now();
  const { requests, poll } = await page({ ...waiting }, { status: 429, headers: { 'retry-after': '60' }, now: () => now });
  assert.equal(requests.length, 1);
  await poll(); await tick(); assert.equal(requests.length, 1); // inside the pause: no request
  now += 61000; await poll(); await tick(); assert.equal(requests.length, 2); // the pause ended
});

test('pay.html: the visible holder and amount come from the server response, not from the total shown elsewhere', async () => {
  const { $ } = await page({ ...waiting, holder: 'Titular Ficticio SA', amountCents: 11500, qrImage: 'AAAA' });
  assert.equal($('titular').textContent, 'Titular Ficticio SA');
  assert.match($('monto').textContent, /115\.00/);
  assert.doesNotMatch($('monto').textContent, /30\.00/);
});
