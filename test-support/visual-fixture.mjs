// Local fixture for visual checks: the real public/*.html served over a fictitious API with the real contract.
// Node: node test-support/visual-fixture.mjs --port 8099   (Ctrl-C to stop). Never talks to a bank, Cognito or production.
// Control (all GET): /__set?getDelay=<ms>&post=ok|lost|created-slow&postDelay=<ms>  ·  /__pay?id=<n>&status=paid|delivered  ·  /__log  ·  /__reset
import http from 'node:http';
import zlib from 'node:zlib';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
// A 120 px checkerboard: it is not a scannable QR and says so in the page banner.
export const PNG = (() => { const w = 120, raw = Buffer.alloc((w * 3 + 1) * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const v = ((x >> 3) + (y >> 3)) % 2 ? 0 : 255, i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = raw[i + 1] = raw[i + 2] = v; } const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(w, 4); ih[8] = 8; ih[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64'); })();

const now = () => Math.floor(Date.now() / 1000);
const mkOrder = (id, o = {}) => ({ id, concept: 'Café ' + id, amount_cents: 3000, list_cents: 3000, status: 'pending', expires_at: now() + 300, attempt: 'sale-' + id, token: 'token-' + id, qr_image: PNG, ver: 1, ...o });
const LONG = 'Torta de chilaquiles con queso Oaxaca extra y frijoles refritos del día para la mesa 12';
const catalog = { holder: 'Cafetería La Prueba', version: 1, chargeMode: 'live', agent: { ai: false }, items: [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }, { id: 'torta', name: 'Torta de chilaquiles con queso Oaxaca', plural: 'Tortas', priceCents: 8500 }] };
// The payer states by token: /pay/<key> (the keys are the page's own states).
const base = { holder: 'Cafetería La Prueba', concept: 'Cuenta de prueba', amountCents: 11500, expiresAt: now() + 300, status: 'pending', expired: false, late: false, qrImage: PNG, qrString: 'x', paidAtCounter: false, invalid: false, duplicate: false, extra: false };
const PAYER = {
  waiting: {}, closing: { expiresAt: now() }, expired: { expired: true, qrImage: null }, paid: { status: 'paid' }, delivered: { status: 'delivered' },
  duplicate: { status: 'paid', duplicate: true }, late: { late: true, expired: true, qrImage: null }, invalid: { invalid: true },
  counter: { paidAtCounter: true, qrImage: null }, counterExtra: { paidAtCounter: true, extra: true, qrImage: null },
  long: { concept: LONG, amountCents: 123456789, holder: 'Negocio con un nombre de titular especialmente largo S.A. de C.V.' },
};

const fresh = () => ({ getDelay: 0, post: 'ok', postDelay: 40000, seq: 100, log: [],
  orders: [mkOrder(1, { concept: LONG, amount_cents: 123456789, list_cents: 123456789 }), mkOrder(2, { status: 'paid', concept: 'Café americano' })] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createFixture() {
  let st = fresh();
  const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'); let body = ''; for await (const c of req) body += c;
    if (u.pathname === '/__reset') { st = fresh(); return send(res, 200, {}); }
    if (u.pathname === '/__set') { for (const [k, v] of u.searchParams) st[k] = /^\d+$/.test(v) ? +v : v; return send(res, 200, { ...st, log: undefined, orders: undefined }); }
    if (u.pathname === '/__pay') { const o = st.orders.find((x) => x.id === +u.searchParams.get('id')); if (o) o.status = u.searchParams.get('status') || 'paid'; return send(res, 200, { ok: !!o }); } // what the webhook would do
    if (u.pathname === '/__many') { // 24 charges (20 to review: 4 incidents, «Consultando» alone and with each) and 18 products, for the paging checks
      const flags = [{ invalid: true }, { late: true }, { duplicate: true }, { extra: true }, { checking: true }, { checking: true, invalid: true }, { checking: true, late: true }, { checking: true, duplicate: true }, { checking: true, extra: true }, { late: true, extra: true }];
      st.orders = [...[...flags, ...flags].map((f, i) => mkOrder(i + 1, { status: 'paid', concept: '1 Torta de jamón y queso, 1 Agua de jamaica, 1 Café americano, 1 Pan dulce, 1 Ensalada de pollo ' + (i + 1), ...f })), ...Array.from({ length: 4 }, (_, i) => mkOrder(i + 21, { status: 'paid', concept: 'Venta ' + (i + 21) }))]; st.many = true; return send(res, 200, { orders: st.orders.length });
    }
    if (u.pathname === '/__log') return send(res, 200, st.log);
    const banner = '<div style="background:#fff1d0;color:#5a3a00;font:14px sans-serif;padding:4px 8px">PRUEBA LOCAL · datos ficticios · sin pago real</div>';
    if (u.pathname === '/') { // the real cashier, with a fixture session instead of Cognito
      const h = readFileSync(PUBLIC + 'cashier.html', 'utf8').replace('<script type="module">', `<script>try{sessionStorage.setItem('token','fixture')}catch{}</script>${banner}<script type="module">`);
      res.writeHead(200, { 'content-type': 'text/html' }); return res.end(h);
    }
    if (u.pathname.startsWith('/pay/')) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(readFileSync(PUBLIC + 'pay.html', 'utf8').replace('<body>', '<body>' + banner)); }
    if (u.pathname === '/voice.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(readFileSync(PUBLIC + 'voice.js')); }
    st.log.push(req.method + ' ' + u.pathname);
    if (u.pathname.startsWith('/api/payment/')) {
      const key = decodeURIComponent(u.pathname.split('/').pop());
      if (st.getDelay) await sleep(st.getDelay);
      const own = st.orders.find((o) => o.token === key); // a charge made through the cashier: the payer sees the same holder and amount
      if (own) return send(res, 200, { ...base, concept: own.concept, amountCents: own.amount_cents, status: own.status === 'delivered' ? 'delivered' : own.status === 'paid' ? 'paid' : 'pending', expiresAt: own.expires_at, qrImage: own.qr_image });
      if (key === 'notFound' || !(key in PAYER)) return send(res, 404, { error: 'not found' });
      return send(res, 200, { ...base, ...PAYER[key], expiresAt: PAYER[key].expiresAt ?? now() + 300 });
    }
    if (u.pathname === '/api/catalog') return send(res, 200, st.many ? { ...catalog, items: Array.from({ length: 18 }, (_, i) => ({ id: 'p' + (i + 1), name: 'Producto ' + (i + 1), plural: 'Productos ' + (i + 1), priceCents: 1000 + i * 100 })) } : catalog);
    if (u.pathname === '/api/store-orders' && req.method === 'GET') return send(res, 200, st.storeOrders ?? []);
    if (u.pathname === '/api/orders' && req.method === 'GET') { if (st.getDelay) await sleep(st.getDelay); return send(res, 200, st.orders); }
    if (u.pathname === '/api/orders' && req.method === 'POST') {
      const b = JSON.parse(body || '{}');
      if (st.post === 'lost') { await sleep(st.postDelay); return send(res, 200, {}); }
      const dup = st.orders.find((o) => o.attempt === b.attempt); // one sale per attempt, like the server
      const items = new Map(catalog.items.map((i) => [i.id, i])), lines = Array.isArray(b.lines) ? b.lines.filter((l) => items.has(l.id)) : [];
      const cents = lines.length ? lines.reduce((n, l) => n + items.get(l.id).priceCents * l.qty, 0) : 11500; // the account's own total, not a fixed one
      const concept = lines.length ? lines.map((l) => `${l.qty}× ${items.get(l.id).name}`).join(', ') : 'Cuenta de prueba';
      const o = dup ?? mkOrder(++st.seq, { attempt: b.attempt, concept, amount_cents: cents, list_cents: cents });
      if (!dup) st.orders.unshift(o);
      if (st.post === 'created-slow') await sleep(st.postDelay);
      return send(res, 200, o);
    }
    if (u.pathname === '/api/day') return send(res, 200, { codi: { cents: 3000, listCents: 3000, count: 1 }, cash: { cents: 0, count: 0 }, transfer: { cents: 0, count: 0 }, top: [], exceptions: [] });
    send(res, 404, { error: 'fixture: ' + u.pathname });
  });
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--port'), port = i > 0 ? +process.argv[i + 1] : 8099;
  createFixture().listen(port, '127.0.0.1', () => console.log('visual fixture on http://localhost:' + port));
}
