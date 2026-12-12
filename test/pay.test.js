import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// H5 (U19): the payer's page promises nothing it cannot do, and never prints the raw QR text.
const page = async (payment) => {
  const html = readFileSync(new URL('../public/pay.html', import.meta.url), 'utf8');
  const code = html.split('<script>')[1].split('</script>')[0];
  const els = {}, el = () => ({ dataset: {}, style: {}, textContent: '', hidden: false, append() {}, set innerHTML(_) {} });
  const $ = (id) => (els[id] ??= el());
  $('ayuda').textContent = html.match(/<p class="mut" id="ayuda">(.*?)<\/p>/)[1]; // what the HTML ships with
  vm.runInContext(code, vm.createContext({
    document: { getElementById: $, createElement: el }, location: { pathname: '/pay/tok' }, setInterval() {}, Date, encodeURIComponent, Math, String,
    fetch: async () => ({ ok: true, status: 200, json: async () => payment }),
  }));
  await new Promise((r) => setTimeout(r, 10));
  return { $, html, els };
};
const waiting = { holder: 'Café Uno', concept: 'Café', amountCents: 3000, status: 'pending', expiresAt: Math.floor(Date.now() / 1000) + 300 };

test('pay.html: the help never sends the payer to «another device» without saying what to do, and does not promise a same-phone payment', async () => {
  const { $ } = await page({ ...waiting, qrImage: 'AAAA' });
  assert.match($('ayuda').textContent, /otro celular/);
  assert.match($('ayuda').textContent, /único celular.*pide en caja otra forma de pago/);
  assert.doesNotMatch($('ayuda').textContent, /abre este enlace/);
  assert.equal($('ayuda').hidden, false);
});

test('pay.html: without a QR image the payer gets a plain notice, never the raw QR text', async () => {
  const { $, html, els } = await page({ ...waiting, qrString: '000201010212SECRET-QR-TEXT' });
  assert.match($('ayuda').textContent, /No pude mostrar el QR\. Pide un cobro nuevo en caja/);
  assert.doesNotMatch(html, /id="qrtexto"/);
  assert.ok(!JSON.stringify(Object.values(els)).includes('SECRET-QR-TEXT')); // no element was given the string
});
