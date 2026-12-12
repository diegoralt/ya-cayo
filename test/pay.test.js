import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// H5 (U19): the payer's page promises nothing it cannot do, and never prints the raw QR text.
const page = async (payment, { fail = false } = {}) => {
  const html = readFileSync(new URL('../public/pay.html', import.meta.url), 'utf8');
  const code = html.split('<script>')[1].split('</script>')[0];
  const els = {}, el = () => ({ dataset: {}, style: {}, textContent: '', hidden: false, append() {}, set innerHTML(_) {} });
  const $ = (id) => (els[id] ??= el());
  $('sello').hidden = true; // as the HTML ships it
  $('ayuda').textContent = html.match(/<p class="mut" id="ayuda">(.*?)<\/p>/)[1]; // what the HTML ships with
  vm.runInContext(code, vm.createContext({
    document: { getElementById: $, createElement: el }, location: { pathname: '/pay/tok' }, setInterval() {}, Date, encodeURIComponent, Math, String,
    fetch: async () => { if (fail) throw new Error('offline'); return { ok: true, status: 200, json: async () => payment }; },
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
  assert.match(failed('estado').dataset.k, /No pude conectar/);
  for (const status of ['paid', 'delivered']) {
    const { $ } = await page({ ...waiting, status, qrImage: 'AAAA' });
    assert.equal($('sello').hidden, false, status);
    assert.equal($('titulo').textContent, 'Pagaste', status);
  }
});
