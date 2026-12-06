// Runs test/contracts/http.json against the current Node backend. The AWS backend runs the same file (from H2).
// The step and matching semantics are documented in the file's "about" field.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sw from 'standardwebhooks';
import { newDb } from './helpers/pg.js';
import { nowSec } from '../src/core.js';
import { createAppServer } from '../src/server.js';

const spec = JSON.parse(readFileSync(new URL('./contracts/http.json', import.meta.url)));
const NO_AI = { config: {}, fetchFn: () => { throw new Error('fetch must not be called'); } };
const SECRET = 'whsec_' + Buffer.from(spec.config.webhookSecretRaw).toString('base64');
const wh = new sw.Webhook(SECRET);

const fill = (v, vars) => typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (_, k) => String(vars[k]))
  : Array.isArray(v) ? v.map((x) => fill(x, vars))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, vars)])) : v;

function match(got, want, at = 'body') {
  if (want === '$absent') return assert.equal(got, undefined, `${at} must be absent`);
  if (want === '$any') return assert.ok(got != null, `${at} must be present`);
  if (Array.isArray(want)) {
    assert.ok(Array.isArray(got), `${at} must be an array`);
    assert.equal(got.length, want.length, `${at} length`);
    return want.forEach((w, i) => match(got[i], w, `${at}[${i}]`));
  }
  if (want && typeof want === 'object') {
    if ('$len' in want) return assert.equal(got?.length, want.$len, `${at} length`);
    assert.ok(got && typeof got === 'object', `${at} must be an object`);
    return Object.entries(want).forEach(([k, w]) => match(got[k], w, `${at}.${k}`));
  }
  assert.equal(String(got), String(want), at);
}
const matches = (got, want) => { try { match(got, want); return true; } catch { return false; } };

// -> { method, path, headers, body } for a "req" or "webhook" step, with {vars} filled in.
function build(st, vars, pin) {
  if (st.webhook) {
    const { id, sign = 'valid', event } = st.webhook;
    const body = JSON.stringify(fill(event, vars)), ts = new Date();
    const headers = sign === 'none' ? {} : { 'webhook-id': id, 'webhook-timestamp': String(Math.floor(ts.getTime() / 1000)), 'webhook-signature': wh.sign(id, ts, body) };
    return { method: 'POST', path: '/webhook', headers: { 'content-type': 'application/json', ...headers }, body: sign === 'altered' ? body + ' ' : body };
  }
  const { method, path, pin: p = pin, body, rawBody } = st.req;
  return {
    method, path: fill(path, vars), headers: { 'x-pin': p, 'content-type': 'application/json' },
    body: rawBody ?? (body === undefined ? (method === 'POST' ? '{}' : undefined) : JSON.stringify(fill(body, vars))),
  };
}

for (const sc of spec.scenarios) {
  test(`contract: ${sc.name}`, async () => {
    const { db } = await newDb();
    const { pin, holder, chargeMode } = spec.config;
    let n = 0;
    const txs = (sc.pey?.txs ?? []).map(({ datePaidOffset, ...t }) => ({ ...t, datePaid: nowSec() + datePaidOffset }));
    const pey = {
      createQr: async () => { if (sc.pey?.createFails) throw new Error('internal-secret'); return { id: `QR${++n}`, qrString: 'cadena', qrImage: 'AAAA' }; },
      listQrTransactions: async () => { if (sc.pey?.queryFails) throw new Error('503'); return txs; },
    };
    const srv = createAppServer({ db, pey, secret: SECRET, pin, holder, chargeMode, agentOpts: NO_AI });
    await new Promise((r) => srv.listen(0, r));
    const send = async ({ method, path, headers, body }) => {
      const r = await fetch(`http://127.0.0.1:${srv.address().port}${path}`, { method, headers, body });
      const text = await r.text();
      return { status: r.status, text, json: text ? JSON.parse(text) : null };
    };
    const vars = {};
    try {
      for (const st of sc.steps) {
        const where = st.webhook ? `webhook ${st.webhook.id}` : `${st.req.method} ${st.req.path}`;
        if (st.parallel) {
          const rs = await Promise.all(Array.from({ length: st.parallel }, (_, i) => send(build(st, { ...vars, i: i + 1 }, pin))));
          const byStatus = {};
          for (const r of rs) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
          assert.deepEqual(byStatus, st.statuses, `${where} statuses`);
          if (st.count) assert.equal(rs.filter((r) => matches(r.json, st.count.where)).length, st.count.n, `${where} count`);
          continue;
        }
        for (let i = 0; i < (st.repeat ?? 1); i++) {
          const r = await send(build(st, vars, pin));
          assert.equal(r.status, st.status, `${where}: ${r.text}`);
          if (st.bodyExcludes) assert.ok(!r.text.includes(st.bodyExcludes), `${where} leaks detail`);
          if (st.body) match(r.json, fill(st.body, vars), where);
          for (const [k, field] of Object.entries(st.save ?? {})) vars[k] = r.json[field];
        }
      }
    } finally { srv.close(); }
  });
}
