import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from './helpers/pg.js';
import { createAppServer } from '../src/server.js';

// POST /api/agent without an AI key: rules on the server, single response shape, behind the PIN.
async function start(chargeMode) {
  const { db } = await newDb();
  let calls = 0;
  const pey = { createQr: async () => { calls++; return { id: 'QR', qrString: 's', qrImage: 'A' }; }, listQrTransactions: async () => [] };
  const srv = createAppServer({ db, pey, secret: 'x', pin: '1234', chargeMode });
  await new Promise((r) => srv.listen(0, r));
  const agent = async (body, pin = '1234') => {
    const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/agent`, { method: 'POST', headers: { 'x-pin': pin, 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  return { db, agent, calls: () => calls, close: () => srv.close() };
}

test('POST /api/agent: no PIN → 401', async () => {
  const s = await start();
  assert.equal((await s.agent({ text: 'un café' }, '')).status, 401);
  s.close();
});

test('POST /api/agent by rules: single shape, source «rules», $0.01 in test mode; it creates nothing', async () => {
  const s = await start();
  const { status, body } = await s.agent({ text: 'tres piezas de pan' });
  assert.equal(status, 200);
  assert.deepEqual(body, { lines: [{ id: 'pan', qty: 3, name: 'Pan dulce', unitCents: 1500 }], listCents: 4500, chargeCents: 1, incomplete: false, doubts: [], source: 'rules', notice: 'por reglas, sin IA' });
  const p = (await s.agent({ text: 'un café y una pizza' })).body;
  assert.deepEqual([p.lines.map((l) => l.id), p.incomplete, p.doubts], [['cafe'], true, ['no reconocí: «una pizza»']]);
  assert.equal(s.calls(), 0);
  assert.equal((await s.db`SELECT count(*) n FROM orders`)[0].n, 0);
  s.close();
});

test('POST /api/agent: over 300 characters or a non-string text → 400 (never truncated); bad JSON → 400', async () => {
  const s = await start('live');
  assert.equal((await s.agent({ text: 'café '.repeat(61) })).status, 400);
  assert.equal((await s.agent({ text: 42 })).status, 400);
  assert.equal((await s.agent({})).status, 400);
  assert.equal((await s.agent('null')).status, 400);
  assert.equal((await s.agent('{')).status, 400);
  assert.equal((await s.agent({ text: 'dos cafés y un pan' })).body.incomplete, true); // $75 > cap in live
  s.close();
});
