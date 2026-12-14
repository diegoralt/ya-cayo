import vm from 'node:vm';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = async (payment, { fail = false, status = 200, transport = null } = {}) => {
  const html = readFileSync(new URL('../../public/pay.html', import.meta.url), 'utf8');
  const code = html.split('<script>')[1].split('</script>')[0];
  const els = {}, el = () => ({ dataset: {}, style: {}, textContent: '', hidden: false, append() {}, set innerHTML(_) {} });
  const $ = (id) => (els[id] ??= el());
  $('sello').hidden = true; // as the HTML ships it
  $('ayuda').textContent = html.match(/<p class="mut" id="ayuda">(.*?)<\/p>/)[1]; // what the HTML ships with
  const requests = [];
  const intervals = {};
  vm.runInContext(code, vm.createContext({ AbortController, setTimeout, clearTimeout,
    document: { getElementById: $, createElement: el }, location: { pathname: '/pay/tok' }, setInterval(fn, ms) { intervals[ms] = fn; }, Date, encodeURIComponent, Math, String,
    fetch: async (url, init = {}) => {
      requests.push({ url, method: init.method ?? 'GET' });
      if (fail || transport?.failed) throw new Error('offline');
      const reply = transport.reply;
      return { ok: reply.code >= 200 && reply.code < 300, status: reply.code, json: async () => reply.body };
    },
  }));
  await new Promise((r) => setTimeout(r, 10));
  return { $, html, els, requests, poll: intervals[5000] };
};

const steps = JSON.parse(readFileSync(0, "utf8"));

const transport = { reply: steps[0] };
const view = await page(null, { transport });
const amount = view.$('monto').textContent;
assert.strictEqual(view.$('qr').hidden, false);
assert.strictEqual(view.$('paymentHelp').hidden, false);
assert.strictEqual(view.$('sello').hidden, true);

for (let i = 1; i <= 4; i++) {
  transport.reply = steps[i];
  await view.poll();
  if (i < 3) {
    assert.match(view.$("estado").dataset.k, /No pudimos consultar/);
    assert.match(view.$("estado").dataset.k, /no vuelvas a pagar/i);
    assert.strictEqual(view.$('sello').hidden, true);
    assert.strictEqual(view.$('monto').textContent, amount);
    assert.strictEqual(view.$('qr').hidden, true);
    assert.strictEqual(view.$('paymentHelp').hidden, true);
    assert.strictEqual(view.$('ayuda').hidden, true);
    assert.notStrictEqual(view.$("titulo").textContent, "Vas a pagar");
  } else {
    const confirmed = steps[i].body.status === "paid" || steps[i].body.status === "delivered";
    assert.strictEqual(view.$('sello').hidden, !confirmed);
    assert.strictEqual(view.$('titulo').textContent, confirmed ? 'Pagaste' : 'Vas a pagar');
    assert.strictEqual(view.$('qr').hidden, confirmed);
    assert.strictEqual(view.$('paymentHelp').hidden, confirmed);
    assert.strictEqual(view.$('ayuda').hidden, confirmed);
  }
}

const requests = view.requests.filter(req => req.url.includes('/api/payment/tok'));
assert.strictEqual(requests.length, 5);
requests.forEach(req => assert.strictEqual(req.method, 'GET'));

const cold = await page(null, { transport: { reply: steps[1] } });
assert.strictEqual(cold.$('paymentHelp').hidden, true);
assert.match(cold.$('estado').dataset.k, /no vuelvas a pagar/i);
