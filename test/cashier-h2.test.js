import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as voice from '../public/voice.js';

// Plan visual-design-review H2: test-mode amounts, tab titles and an empty «Agregar», over the page's whole script.
const boot = async (chargeMode, orders = []) => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', value: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() { this.focused = true; } });
  const fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/catalog' ? { version: 0, chargeMode, holder: 'Café Uno', items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? orders : {}) });
  const els = {}, $ = (id) => (els[id] ??= el()), doc = { getElementById: $, createElement: el, addEventListener() {}, title: '' };
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout, ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setInterval() {}, document: doc,
    sessionStorage: { getItem: (k) => (k === 'token' ? '1' : null), setItem() {}, removeItem() {} } }));
  await new Promise((r) => setTimeout(r, 30));
  return { $, doc };
};
const text = (node) => (node.children ?? []).map((c) => c.textContent).join(' | ');

test('cashier.html H2: in test mode the CTA says «Probar QR · $0.01» while the total stays what cash and transfer record', async () => {
  const { $ } = await boot('test');
  $('menu').children[0].onclick(); $('menu').children[0].onclick();
  assert.equal($('cobrar').textContent, 'Probar QR · $0.01');
  assert.equal($('agres').children.find((c) => c.className === 'total').textContent, '$60.00'); // never the cent: manual methods record the whole account
  assert.match(text($('agres')), /Efectivo y transferencia registran \$60\.00.*QR de CoDi cobra solo \$0\.01/);
  const ul = $('agres').children.find((c) => c.children?.length), row = ul.children[0];
  assert.equal(row.className, 'ticket-line'); // R03: the subtract button lives in a 48 px column of its own row
});

test('cashier.html H2: in live mode the CTA and the total keep the list amount', async () => {
  const { $ } = await boot('live');
  $('menu').children[0].onclick(); $('menu').children[0].onclick();
  assert.equal($('cobrar').textContent, 'Cobrar $60.00 con CoDi');
  assert.equal($('agres').children.find((c) => c.className === 'total').textContent, '$60.00');
  assert.doesNotMatch(text($('agres')), /Efectivo y transferencia registran/);
});

test('cashier.html H2: each tab sets its own title, and an empty «Agregar» answers and focuses the box', async () => {
  const { $, doc } = await boot('live');
  $('t-reports').onclick(); assert.equal(doc.title, 'Ya Cayó · Reportes');
  $('t-products').onclick(); assert.equal(doc.title, 'Ya Cayó · Productos');
  $('t-checkout').onclick(); assert.equal(doc.title, 'Ya Cayó · Cobrar');
  $('agtxt').value = '  '; await $('agbtn').onclick();
  assert.match($('agentStatus').textContent, /Escribe lo que vendes/);
  assert.equal($('agtxt').focused, true);
});

test('cashier.html H2 (V04): the QR detail leads with the amount it charges, and names the list total as illustrative only when they differ', async () => {
  const now = Math.floor(Date.now() / 1000), base = { id: 'a1', concept: '2 cafés', status: 'pending', expires_at: now + 300, attempt: 'x', qr: 'AAAA' };
  const test = await boot('test', [{ ...base, amount_cents: 1, list_cents: 6000 }]);
  assert.equal(test.$('resumen').textContent, '$0.01');
  assert.match(test.$('resumen2').textContent, /Total de la cuenta \(ilustrativo\): \$60\.00/);
  const manual = await boot('test', [{ ...base, amount_cents: 1, list_cents: 6000, status: 'paid', manual_method: 'cash' }]); // QR turned into a cash record
  assert.equal(manual.$('resumen').textContent, '$60.00');
  assert.doesNotMatch(manual.$('resumen2').textContent, /ilustrativo/);
  const live = await boot('live', [{ ...base, amount_cents: 6000, list_cents: 6000 }]);
  assert.equal(live.$('resumen').textContent, '$60.00');
  assert.doesNotMatch(live.$('resumen2').textContent, /ilustrativo/);
});

test('cashier.html H2 (B14, B15): an empty report says there are no sales with products and no payment incidents', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('async function paintDay'), html.indexOf("$('actualizarCorte')"));
  const box = { children: [], append(...c) { this.children.push(...c); }, set innerHTML(_) { this.children = []; } };
  const el = (tag, text, cls) => ({ tag, textContent: text, className: cls, style: {}, append() {} });
  const day = { codi: { cents: 0, listCents: 0, count: 0 }, cash: { cents: 0, count: 0 }, transfer: { cents: 0, count: 0 }, top: [], exceptions: [] };
  const ctx = vm.createContext({ el, pesos: (c) => '$' + (c / 100).toFixed(2), $: () => box, api: async () => day, tab: 'reports', catalog: [], appendReportExceptions() {}, reportVersion: 0 });
  vm.runInContext(code, ctx); await vm.runInContext('paintDay()', ctx);
  assert.match(text(box), /Aún no hay ventas con productos hoy/);
  assert.match(text(box), /Sin incidencias de pago registradas/);
});

// Plan visual-design-review H4 (A01, A07): the page never stays blank, and the business is named once the catalog arrives.
test('cashier.html H4: the opening notice, the no-JavaScript notice and the business name', async () => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  assert.match(html, /<noscript>.*necesita JavaScript/s);
  assert.match(html, /id="boot"[^>]*>Abriendo la caja…/);
  assert.match(html, /No se pudo abrir la caja\. Recarga la página/); // the classic script that survives a failed module
  const { $ } = await boot('test');
  assert.equal($('boot').hidden, true); // show() takes the notice away once the script ran
  assert.deepEqual([$('businessName').textContent, $('businessName').hidden], ['Café Uno', false]); // A07
});
