// Runs test/contracts/http.json against the current Node backend. The AWS backend runs the same file (from H2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newDb } from './helpers/pg.js';
import { nowSec } from '../src/core.js';
import { createAppServer } from '../src/server.js';

const spec = JSON.parse(readFileSync(new URL('./contracts/http.json', import.meta.url)));
const NO_AI = { config: {}, fetchFn: () => { throw new Error('fetch must not be called'); } };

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
  assert.equal(String(got), String(want), at); // ids saved from JSON come back as strings in the path
}

for (const sc of spec.scenarios) {
  test(`contract: ${sc.name}`, async () => {
    const { db } = await newDb();
    const { pin, holder, chargeMode } = spec.config;
    let n = 0;
    const txs = (sc.pey?.txs ?? []).map(({ datePaidOffset, ...t }) => ({ ...t, datePaid: nowSec() + datePaidOffset }));
    const pey = {
      createQr: async () => { if (sc.pey?.createFails) throw new Error('internal-secret'); return { id: `QR${++n}`, qrString: 'cadena', qrImage: 'AAAA' }; },
      listQrTransactions: async () => txs,
    };
    const srv = createAppServer({ db, pey, secret: 'x', pin, holder, chargeMode, agentOpts: NO_AI });
    await new Promise((r) => srv.listen(0, r));
    const vars = {};
    try {
      for (const st of sc.steps) {
        for (let i = 0; i < (st.repeat ?? 1); i++) {
          const { method, path, pin: p = pin, body, rawBody } = st.req;
          const r = await fetch(`http://127.0.0.1:${srv.address().port}${fill(path, vars)}`, {
            method, headers: { 'x-pin': p, 'content-type': 'application/json' },
            body: rawBody ?? (body === undefined ? (method === 'POST' ? '{}' : undefined) : JSON.stringify(fill(body, vars))),
          });
          const text = await r.text();
          const where = `${method} ${path}`;
          assert.equal(r.status, st.status, `${where}: ${text}`);
          if (st.bodyExcludes) assert.ok(!text.includes(st.bodyExcludes), `${where} leaks detail`);
          const json = text ? JSON.parse(text) : null;
          if (st.body) match(json, fill(st.body, vars), where);
          for (const [k, field] of Object.entries(st.save ?? {})) vars[k] = json[field];
        }
      }
    } finally { srv.close(); }
  });
}
