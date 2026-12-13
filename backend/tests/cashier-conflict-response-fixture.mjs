import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cashierPage } from '../../test-support/cashier-page.mjs';

const conflict = JSON.parse(readFileSync(0, 'utf8'));

const id = conflict.old[0].id;
let hold = false, release;

const view = await cashierPage({ orders: conflict.old, send: async (url) => {
  if (url === `/api/orders/${id}/manual`) return conflict.conflict;
  if (url === '/api/orders' && hold) return new Promise(resolve => release = () => resolve({ code: 200, body: conflict.old }));
} });

await view.run(`openOrder(${id})`);
hold = true;

const action = view.$('cajaEfectivo').onclick();
await new Promise(setImmediate);

try {
  assert.equal(view.run(`findOrder(${id}).status`), 'paid', '409 carries a confirmed paid version');
  assert.equal(view.$('qr').hidden, true);
} finally {
  release();
  await action;
}

assert.equal(view.run(`findOrder(${id}).status`),'paid');
assert.equal(view.$('qr').hidden,true);
