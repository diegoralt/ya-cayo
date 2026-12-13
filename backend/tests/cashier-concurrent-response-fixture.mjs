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

async function checkCompletedPollBeforeAction(old, failed, recovered) {
  let releaseAction, releaseRefresh, hold = false;
  const id = old[0].id;
  const options = { orders: old, send: async (url) => {
    if (url === `/api/orders/${id}/reconcile`) return new Promise(resolve => releaseAction = () => resolve({ code: 200, body: failed }));
    if (url === '/api/orders' && hold) return new Promise(resolve => releaseRefresh = () => resolve({ code: 200, body: [failed.order] }));
  } };

  const view = await cashierPage(options);
  await view.run(`openOrder(${id})`);
  const action = view.$('conciliar').onclick();
  await new Promise(setImmediate);
  await view.refresh();
  hold = true;
  releaseAction();
  await new Promise(setImmediate);

  try {
    assert.equal(view.run(`findOrder(${id}).checking`), true, 'the action already reported bank uncertainty');
    assert.equal(view.$('qr').hidden, true);
  } finally {
    releaseRefresh();
    await action;
  }
hold = false;
options.orders = [recovered.order];
options.send = async (url) => {
  if (url === `/api/orders/${old[0].id}/reconcile`) return { code: 200, body: recovered };
};

await view.$('conciliar').onclick();
assert.equal(view.$('qr').hidden, false);
assert.equal(view.$('porCaja').hidden, false);
assert.equal(view.$('sello').hidden, true);

}

// Invocation
await checkCompletedPollBeforeAction(old, failed, recovered);
