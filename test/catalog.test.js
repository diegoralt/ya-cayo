import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTicket, chargeModeOf } from '../src/catalog.js';

const live = { chargeMode: 'live' }, testMode = { chargeMode: 'test' };

test('chargeModeOf: only an explicit «live» charges the amount; missing or unknown is «test»', () => {
  assert.equal(chargeModeOf('live'), 'live');
  for (const v of [undefined, '', 'LIVE', 'prod', 'test']) assert.equal(chargeModeOf(v), 'test');
});

test('buildTicket: amount and concept come from the catalog, in cents', () => {
  assert.deepEqual(buildTicket([{ id: 'cafe', qty: 1 }, { id: 'pan', qty: 1 }], live), { concept: '1 café, 1 pan dulce', listCents: 4500, chargeCents: 4500 });
  assert.equal(buildTicket([{ id: 'jugo', qty: 2 }], live).concept, '2 jugos');
});

test('buildTicket: over the cap in «live» is rejected, never truncated; exactly the cap is accepted', () => {
  assert.equal(buildTicket([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], live).error, 'tope de la demo: $50'); // $75
  assert.equal(buildTicket([{ id: 'pan', qty: 1 }, { id: 'capu', qty: 1 }], live).error, 'tope de la demo: $50'); // $55
  assert.equal(buildTicket([{ id: 'jugo', qty: 2 }], live).chargeCents, 5000); // $50
});

test('buildTicket in «test»: the demo phrase ($75 of list) charges $0.01 and keeps the list total', () => {
  assert.deepEqual(buildTicket([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], testMode), { concept: '2 cafés, 1 pan dulce', listCents: 7500, chargeCents: 1 });
  assert.equal(buildTicket([{ id: 'cafe', qty: 2 }]).chargeCents, 1); // no mode given = test
});

test('buildTicket rejects unknown ids, repeated ids, bad quantities and bad shapes', () => {
  const bad = [
    undefined, null, {}, [], 'cafe',
    [{ id: 'pizza', qty: 1 }], [{ id: '__proto__', qty: 1 }], [{ qty: 1 }], [null],
    [{ id: 'cafe', qty: 1 }, { id: 'cafe', qty: 1 }],
    [{ id: 'cafe', qty: 0 }], [{ id: 'cafe', qty: 21 }], [{ id: 'cafe', qty: 1.5 }], [{ id: 'cafe', qty: '2' }], [{ id: 'cafe' }],
    Array.from({ length: 11 }, () => ({ id: 'cafe', qty: 1 })),
  ];
  for (const l of bad) assert.ok(buildTicket(l, live).error, JSON.stringify(l));
});

test('buildTicket ignores any price, total or concept sent along the lines', () => {
  const t = buildTicket([{ id: 'cafe', qty: 1, priceCents: 1, amount: 0.01, concept: 'x' }], live);
  assert.deepEqual(t, { concept: '1 café', listCents: 3000, chargeCents: 3000 });
});
