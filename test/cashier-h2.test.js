import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as voice from '../public/voice.js';

// Plan visual-design-review H2: test-mode amounts, tab titles and an empty «Agregar», over the page's whole script.
const boot = async (chargeMode) => {
  const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
  const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
  const el = () => ({ children: [], dataset: {}, style: {}, textContent: '', value: '', set innerHTML(_) { this.children = []; }, append(...c) { this.children.push(...c); }, setAttribute() {}, scrollIntoView() {}, focus() { this.focused = true; } });
  const fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/catalog' ? { version: 0, chargeMode, items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } : url === '/api/orders' ? [] : {}) });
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
  assert.equal(row.className, 'linea'); // R03: the subtract button lives in a 48 px column of its own row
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
