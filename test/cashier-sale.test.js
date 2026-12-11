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
    vm.runInContext(code, vm.createContext({
      ...voice, fetch, crypto, location: { search: '' }, URLSearchParams, navigator: {}, window: {}, setInterval() {}, document: { getElementById: $, createElement: el, addEventListener() {} },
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
  await $('agbtn').onclick();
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
