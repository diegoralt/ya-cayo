import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixture, PNG } from '../test-support/visual-fixture.mjs';

const start = () => new Promise((resolve) => { const s = createFixture(); s.listen(0, '127.0.0.1', () => resolve(s)); });
const get = async (s, path, init) => { const r = await fetch(`http://127.0.0.1:${s.address().port}${path}`, init); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, text: t, json: j }; };

test('visual fixture: serves the real pages and the payer states by token', async () => {
  const s = await start();
  try {
    assert.match((await get(s, '/')).text, /PRUEBA LOCAL/);
    assert.match((await get(s, '/pay/waiting')).text, /id="estado"/);
    const paid = (await get(s, '/api/payment/paid')).json;
    assert.equal(paid.status, 'paid');
    assert.equal((await get(s, '/api/payment/duplicate')).json.duplicate, true);
    assert.equal((await get(s, '/api/payment/invalid')).json.invalid, true);
    assert.equal((await get(s, '/api/payment/counter')).json.paidAtCounter, true);
    assert.equal((await get(s, '/api/payment/notFound')).status, 404);
    assert.equal((await get(s, '/api/payment/waiting')).json.qrImage, PNG);
  } finally { s.close(); }
});

test('visual fixture: one sale per attempt, and a lost or slow POST still leaves what the server did', async () => {
  const s = await start();
  try {
    const post = (attempt) => get(s, '/api/orders', { method: 'POST', body: JSON.stringify({ attempt }) });
    const a = await post('att-1'), b = await post('att-1');
    assert.equal(a.json.id, b.json.id); // the same attempt never creates a second charge
    await get(s, '/__set?post=created-slow&postDelay=20');
    const c = await post('att-2');
    assert.equal(c.status, 200);
    const list = (await get(s, '/api/orders')).json;
    assert.ok(list.some((o) => o.attempt === 'att-2')); // the charge exists, as the cashier's lookup expects
    await get(s, '/__reset');
    assert.equal((await get(s, '/api/orders')).json.some((o) => o.attempt === 'att-2'), false);
  } finally { s.close(); }
});
