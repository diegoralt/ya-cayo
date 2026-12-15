// «Tienda en línea» (docs/changes/2026-12-15-store-orders-and-catalog-sync): read-only, apart from the counter's list, never a cause of «sin conexión».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cashierPage } from '../test-support/cashier-page.mjs';

const rows = [{ id: 7, concept: 'Pedido #7', amount_cents: 12345, status: 'paid', expired: false, review: false },
  { id: 8, concept: 'Pedido #8 <b>x</b>', amount_cents: 3000, status: 'pending', expired: true, review: false }];

test('shows the store charges apart, as text, and keeps them out of the counter list', async () => {
  const view = await cashierPage({ storeOrders: { code: 200, body: rows } });
  await view.refresh(); await new Promise((r) => setTimeout(r, 20));
  assert.equal(view.$('storeBox').hidden, false);
  const items = view.$('storeRows').children.map((li) => li.textContent);
  assert.deepEqual(items, ['Pedido #7 · $123.45 · Pagado', 'Pedido #8 <b>x</b> · $30.00 · Vencido']);
  assert.equal(view.$('filas').children.length, 0);
});

test('a failing store list neither hides the counter nor marks the cashier as down', async () => {
  const view = await cashierPage({ storeOrders: { code: 500, body: {} } });
  await view.refresh(); await new Promise((r) => setTimeout(r, 20));
  assert.equal(view.$('storeBox').hidden, true);
  assert.equal(view.run('failed'), false);
});
