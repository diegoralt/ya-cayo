import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cashierPage } from '../../test-support/cashier-page.mjs';

const steps = JSON.parse(readFileSync(0, 'utf8'));
const options = { orders: steps[0].body };
const view = await cashierPage(options);
await view.$('waiting-charges').children[0].onclick();
const amount = view.$('resumen').textContent;
assert.equal(view.$('qr').hidden, false);
assert.equal(view.$('sello').hidden, true);
for (let index = 1; index < steps.length; index++) {
  assert.equal(steps[index].code, 200);
  options.orders = steps[index].body;
  await view.refresh();
  assert.equal(view.$('resumen').textContent, amount);
  if (index < 3) {
    assert.equal(view.$('qr').hidden, true);
    assert.equal(view.$('porCaja').hidden, true);
    assert.equal(view.$('reloadQr').hidden, true);
    assert.equal(view.$('sello').hidden, true);
    assert.match(view.$('estado').textContent, /No pudimos consultar/);
    assert.match(view.$('estado').textContent, /no pidas otro pago/i);
  } else {
    const confirmed = steps[index].body[0].status === 'paid' || steps[index].body[0].status === 'delivered';
    assert.equal(view.$('sello').hidden, !confirmed);
    assert.equal(view.$('qr').hidden, confirmed);
    assert.equal(view.$('porCaja').hidden, confirmed);
  }
}
assert.equal(view.requests.filter(request => request.method !== 'GET').length, 0);
