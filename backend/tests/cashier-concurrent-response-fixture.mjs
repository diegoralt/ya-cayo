import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cashierPage } from '../../test-support/cashier-page.mjs';

const { old, failed, recovered } = JSON.parse(readFileSync(0, 'utf8'));

let release, delay = false;
const options = {
  orders: old,
  send: async (url, init) => {
    if (url === '/api/orders' && delay) return new Promise(resolve => release = () => resolve({ code: 200, body: old }));
    if (url === `/api/orders/${old[0].id}/reconcile`) return { code: 200, body: failed };
  }
};

const view = await cashierPage(options);
await view.run(`openOrder(${old[0].id})`);
delay = true;
const polling = view.refresh();
await new Promise(setImmediate);
await view.$('conciliar').onclick();
assert.equal(view.$('qr').hidden, true);
release();
await polling;
assert.equal(view.$('qr').hidden, true);
assert.equal(view.$('porCaja').hidden, true);
assert.equal(view.$('sello').hidden, true);

delay = false;
options.orders = [recovered.order];
options.send = async (url) => {
  if (url === `/api/orders/${old[0].id}/reconcile`) return { code: 200, body: recovered };
};

await view.$('conciliar').onclick();
assert.equal(view.$('qr').hidden, false);
assert.equal(view.$('porCaja').hidden, false);
assert.equal(view.$('sello').hidden, true);
assert.equal(view.requests.filter(r => r.method === 'POST' && r.url === '/api/orders').length, 0);
