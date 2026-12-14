import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
const states = html.slice(html.indexOf('let pinnedOrder ='), html.indexOf('const held ='));
const detail = html.slice(html.indexOf('function paintDetail()'), html.indexOf('// Bottom bar:'));
const exceptions = html.match(/const EXCEPTION = .+;/)[0];
const network = html.slice(html.indexOf('async function api('), html.indexOf('// Three tabs;'));
function render(changes = {}, failed = false, transport = {}) {
  const order = {
    id: 17,
    ver: 1,
    concept: 'Café',
    amount_cents: 3000,
    list_cents: 3000,
    status: 'pending',
    expires_at: Math.floor(Date.now() / 1000) + 300,
    attempt: 'sale-17',
    qr_image: 'AAAA',
    qr_string: 'unused',
    ...changes
  };
  const els = {};
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', hidden: false, className: '', append(...c) { this.children.push(...c); }, set innerHTML(_) { this.children = []; }, setAttribute() {}, scrollIntoView() {}, focus() {} });
  const $ = (id) => (els[id] ??= el());
  const context = vm.createContext({ AbortController, setTimeout, clearTimeout,
    $, document: { createElement: el }, failed, failKind: 'offline', RED: { offline: 'sin conexión' }, slowCalls: 0, orders: [order], selId: order.id,
    viewing: true, token: 'fixture', tab: 'checkout', paintAction() {}, paintWaiting() {}, paintList() {},
    fetch: (...args) => transport.fetch(...args),
    pesos: cents => '$' + (cents / 100).toFixed(2), Date, Math, String, JSON
  });
  vm.runInContext(states + '\n' + exceptions + '\n' + network + '\n' + detail + '\npaintDetail();', context);
  return { $, context, repaint: () => vm.runInContext('paintDetail();', context), text: $('estado').children.map(child => child.textContent).join(' ') };
}

test('paid invalid', async () => {
  const { $, text } = render({ status: 'paid', invalid: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Monto no coincide'), 'text should include Monto no coincide');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('paid late', async () => {
  const { $, text } = render({ status: 'paid', late: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago tardío'), 'text should include Pago tardío');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('paid duplicate', async () => {
  const { $, text } = render({ status: 'paid', duplicate: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago duplicado'), 'text should include Pago duplicado');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('paid extra', async () => {
  const { $, text } = render({ status: 'paid', extra: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago extra'), 'text should include Pago extra');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('delivered invalid', async () => {
  const { $, text } = render({ status: 'delivered', invalid: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Monto no coincide'), 'text should include Monto no coincide');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('delivered late', async () => {
  const { $, text } = render({ status: 'delivered', late: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago tardío'), 'text should include Pago tardío');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('delivered duplicate', async () => {
  const { $, text } = render({ status: 'delivered', duplicate: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago duplicado'), 'text should include Pago duplicado');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});

test('delivered extra', async () => {
  const { $, text } = render({ status: 'delivered', extra: true });
  assert($('sello').hidden === false, 'sello.hidden should be false');
  assert($('sello').textContent.includes('revisar'), 'sello.textContent should include revisar');
  assert(text.includes('Pago extra'), 'text should include Pago extra');
  assert($('qr').hidden === true, 'qr.hidden should be true');
  assert($('estado').className.includes('e-warn'), 'estado.className should include e-warn');
});


test('pending invalid', async () => {
  const { $, text } = render({ status: 'pending', invalid: true });
  assert($('sello').hidden === true, 'sello.hidden should be true');
  assert(text.includes('Monto no coincide'), 'text should include Monto no coincide');
});

test('pending late', async () => {
  const { $, text } = render({ status: 'pending', late: true });
  assert($('sello').hidden === true, 'sello.hidden should be true');
  assert(text.includes('Pago tardío'), 'text should include Pago tardío');
});

test('pending manual_method cash extra true', async () => {
  const { $, text } = render({ status: 'pending', manual_method: 'cash', extra: true });
  assert($('sello').hidden === true, 'sello.hidden should be true');
  assert(text.includes('Pago extra'), 'text should include Pago extra');
});
test('paid invalid failed=true', async (t) => {
    const { $, text } = render({ status: 'paid', invalid: true }, true);
    assert(!$('sello').hidden);
    assert(text.includes('Monto no coincide'));
    assert(text.includes('No pudimos consultar'));
    assert(text.includes('No repitas el pago'));
});


test('broken QR retries the same order with one GET', async () => {
  const calls = [];
  const transport = {};
  const view = render({}, false, transport);

  transport.fetch = async (url, init) => {
    calls.push({ url, method: init.method ?? "GET" });
    return {
      ok: true,
      status: 200,
      json: async () => ({ ...view.context.orders[0], qr_image: "BBBB" })
    };
  };

  view.$("qr").onerror();
  view.repaint();

  assert.strictEqual(view.$("qr").hidden, true);
  assert.match(view.$("qrNotice").textContent, /#17.*no vuelvas a pagar/i);

  await view.$("reloadQr").onclick();
  assert.strictEqual(view.$("qr").hidden, true);
  view.$("qr").onload();

  assert.strictEqual(view.$("qr").hidden, false);
  assert.strictEqual(view.$("qrNotice").hidden, true);

  assert.deepStrictEqual(calls, [{ url: "/api/orders/17", method: "GET" }]);
});

test('reload QR code and update order status', async () => {
  const transport = {};
  const view = render({}, false, transport);
  const oldPending = view.context.orders[0];
  let resolve;
  let count = 0;
  transport.fetch = () => {
    count++;
    return new Promise(r => resolve = r);
  };

  const loading = view.$("reloadQr").onclick();
  // DO NOT await loading yet

  // Simulate second click
  view.$("reloadQr").onclick();

  // Assert count is 1 and reloadQr is disabled
  assert.strictEqual(count, 1);
  assert.strictEqual(view.$("reloadQr").disabled, true);

  // Simulate newer server result
  view.context.orders[0] = { ...oldPending, status: "paid", ver: 2 };
  view.repaint();

  // Assert sello is not hidden
  assert.strictEqual(view.$("sello").hidden, false);

  // Resolve the fetch promise
  resolve({ ok: true, status: 200, json: async () => oldPending });
  await loading;

  // Assert sello is still not hidden, order status is paid, qr is hidden, and count is 1
  assert.strictEqual(view.$("sello").hidden, false);
  assert.strictEqual(view.context.orders[0].status, "paid");
  assert.strictEqual(view.$("qr").hidden, true);
  assert.strictEqual(count, 1);
});

test('Render QR code with no payment attempt', async () => {
  const view = render({ qr_image: null });
  assert(view.$('qr').hidden === true);
  assert(view.$('qrNotice').hidden === false);
  assert(view.$('reloadQr').hidden === false);
  assert(view.$('qrNotice').textContent.match(/#17.*no vuelvas a pagar/i));
});

test('Handle offline error during reload', async () => {
  const transport = {};
  const view = render({}, false, transport);
  let reject;
  let count = 0;
  transport.fetch = () => {
    count++;
    return new Promise((_, r) => {
      reject = r;
    });
  };

  const loading = view.$('reloadQr').onclick();
  // Do not await yet

  // Simulate selecting another order
  view.context.orders = [{ ...view.context.orders[0], id: 18 }];
  view.context.selId = 18;
  view.repaint();

  reject(new Error("offline"));
  await loading;

  assert(count === 1);
  assert(view.$('qr').hidden === false);
  assert(view.$('qrNotice').hidden === true);
  assert(view.$('sello').hidden === true);
});
