import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { openDb, createOrder, deliver, orderView, countFailure, refundAttempt, nowSec, recordOtherMethod, metrics } from './core.js';
import { handleWebhook, reconcileOnRead, reconcileMarking, POST_WINDOW } from './reconciliation.js';
import { createPeyClient } from './pey.js';
import { CATALOG, CAP_CENTS, buildTicket, chargeModeOf, textTooLong } from './catalog.js';
import { createAgent } from './agent.js';

const MAX_BODY = 64 * 1024;
export { CAP_CENTS };
export const MAX_LIVE = 3;
const MAX_FAILURES = 10, WINDOW_S = 60; // PIN: 10 failures per minute per IP (counter in the DB, shared across instances)
// Dev/tests only: on Vercel the pages are static (vercel.json). Only these two; never the repo directory.
const page = (n) => readFileSync(new URL(`../public/${n}`, import.meta.url));

// Defense headers on every response. CSP: no external resources; inline scripts and styles of the pages stay allowed.
const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const json = (res, code, obj) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(obj));
const equal = (a = '', b = '') => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// If the runtime (e.g. Vercel helpers) already consumed the body, reading it would silently give '': fail loudly (500) instead of accepting an empty body.
async function readBody(req) {
  if (req.body !== undefined || req.readableEnded) throw Object.assign(new Error('body already consumed by the runtime (Vercel helpers on? NODEJS_HELPERS=0)'), { code: 500 });
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) throw Object.assign(new Error('too large'), { code: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// What the payer sees: no transactions or internal ids.
function publicView(v, holder) {
  return {
    holder, concept: v.concept, amountCents: v.amount_cents, expiresAt: v.expires_at,
    status: v.status, expired: v.expired, late: v.late, qrImage: v.qr_image, qrString: v.qr_string,
  };
}
const cashierView = ({ transactions, ...v }) => ({ ...v, transactions: transactions.length });

const applyHeaders = (res) => { for (const [k, v] of Object.entries(SECURITY)) res.setHeader(k, v); };

// handler(req, res) without its own server: used by api/index.js on Vercel and by createAppServer in dev/tests.
// chargeMode: 'test' (default, charges $0.01) or 'live' (charges the amount); see src/catalog.js.
export function createHandler({ db, pey, secret, pin, holder = '[titular por declarar]', fee = 0.03, onVercel = !!process.env.VERCEL, chargeMode: mode, agentOpts }) {
  const chargeMode = chargeModeOf(mode);
  const propose = createAgent({ db, ...agentOpts }); // AI only with its env config; otherwise rules
  return async (req, res) => {
    applyHeaders(res);
    try {
      const url = new URL(req.url, 'http://x');
      const path = url.pathname;
      if (req.method === 'GET' && path === '/health') return json(res, 200, { ok: true, app: 'ya-cayo' });
      if (req.method === 'POST' && path === '/webhook') {
        const code = await handleWebhook({ db, pey, secret }, await readBody(req), req.headers);
        return res.writeHead(code).end();
      }
      // Payer: no PIN, by unguessable token.
      const mv = path.match(/^\/api\/payment\/([\w-]+)$/);
      if (req.method === 'GET' && mv) {
        const [o] = await db`SELECT id, qr_id, status, expires_at FROM orders WHERE token=${mv[1]}`;
        const id = o?.id;
        if (o) await reconcileOnRead(db, pey, [o]); // webhook backup without a background process
        return id ? json(res, 200, publicView(await orderView(db, id), holder)) : json(res, 404, { error: 'no existe' });
      }
      if (!path.startsWith('/api/')) return res.writeHead(404).end();

      // Cashier: everything else requires the demo PIN.
      // The IP is only taken from the header Vercel overwrites; outside Vercel any header is forgeable: the socket is used.
      const ip = (onVercel && req.headers['x-vercel-forwarded-for']?.split(',')[0].trim()) || req.socket.remoteAddress, now = nowSec();
      const f = await countFailure(db, ip, WINDOW_S, now); // reserves the attempt before checking the PIN
      if (f.n > MAX_FAILURES) { await refundAttempt(db, ip, f.until); return res.writeHead(429, { 'content-type': 'application/json', 'retry-after': Math.max(1, f.until - now) }).end(JSON.stringify({ error: 'demasiados intentos; espera un minuto' })); } // the rejected one verifies nothing (gives no extra guesses) and releases its reservation, so concurrent successes cannot pin the counter
      if (!equal(req.headers['x-pin'], pin)) return json(res, 401, { error: 'PIN incorrecto' });
      await refundAttempt(db, ip, f.until); // good PIN: it does not count as a failure
      if (req.method === 'GET' && path === '/api/metrics') return json(res, 200, { ...(await metrics(db, fee)), fee });
      if (req.method === 'GET' && path === '/api/catalog') return json(res, 200, { items: CATALOG, chargeMode, capCents: CAP_CENTS, agent: propose.info });
      if (req.method === 'POST' && path === '/api/agent') {
        // Proposes ticket lines only (AI if configured, else rules); the cashier confirms and /api/orders prices them again.
        const text = JSON.parse((await readBody(req)) || '{}')?.text;
        if (textTooLong(text)) return json(res, 400, { error: 'texto de hasta 300 caracteres' }); // never truncated: it could drop products
        return json(res, 200, await propose(text, { chargeMode }));
      }
      if (req.method === 'GET' && path === '/api/orders') {
        // Candidates to reconcile: every order inside the window, not only the 20 shown.
        const candidates = await db`SELECT id, qr_id, status, expires_at FROM orders WHERE qr_id IS NOT NULL AND expires_at + ${POST_WINDOW} >= ${nowSec()} ORDER BY id DESC`;
        await reconcileOnRead(db, pey, [...candidates]);
        const ids = await db`SELECT id FROM orders WHERE qr_id IS NOT NULL ORDER BY id DESC LIMIT 20`;
        // Sequential on purpose: up to 20 orders x 3 queries fired at once hang the transaction pooler (found in production, H9).
        const views = [];
        for (const { id } of ids) views.push(cashierView(await orderView(db, id)));
        return json(res, 200, views);
      }
      if (req.method === 'POST' && path === '/api/orders') {
        const b = JSON.parse((await readBody(req)) || '{}');
        let concept, cents;
        if (b.lines !== undefined) {
          // Catalog ticket: amount and concept come only from the server catalog; the client's are ignored.
          // Invalid lines are rejected, never downgraded to a manual charge.
          const t = buildTicket(b.lines, { chargeMode });
          if (t.error) return json(res, 400, { error: t.error });
          if (b.method === 'other') { await recordOtherMethod(db, t.concept, t.listCents); return json(res, 201, { recorded: true }); }
          ({ concept, chargeCents: cents } = t);
        } else {
          // Manual charge (labeled in the UI): free concept and amount, same cap; in 'test' it charges $0.01.
          cents = Math.round(Number(b.amount) * 100);
          concept = String(b.concept ?? '').trim().slice(0, 100);
          if (!concept || !Number.isFinite(cents) || cents < 1) return json(res, 400, { error: 'concepto y monto > 0' });
          if (cents > CAP_CENTS) return json(res, 400, { error: 'tope de la demo: $50' });
          if (b.method === 'other') { await recordOtherMethod(db, concept, cents); return json(res, 201, { recorded: true }); }
          if (chargeMode !== 'live') cents = 1;
        }
        const attempt = /^[\w-]{8,64}$/.test(b.attempt ?? '') ? b.attempt : randomUUID(); // stable key of the charge: a retry does not duplicate the QR
        const r = await createOrder(db, pey, { concept, amountCents: cents, attempt, maxLive: MAX_LIVE }); // the server fixes the amount in the QR
        if (r.full) return json(res, 409, { error: `máximo ${MAX_LIVE} cobros vivos` });
        if (r.creating) return json(res, 409, { error: 'el cobro se está creando; vuelve a pulsar Cobrar en unos segundos' });
        return json(res, 201, cashierView(await orderView(db, r.id)));
      }
      const mo = path.match(/^\/api\/orders\/(\d+)(?:\/(deliver|reconcile))?$/);
      if (mo) {
        const id = Number(mo[1]);
        const v = await orderView(db, id);
        if (!v) return json(res, 404, { error: 'no existe' });
        if (req.method === 'GET' && !mo[2]) return json(res, 200, cashierView(v));
        if (req.method === 'POST' && mo[2] === 'deliver') return json(res, 200, { ...(await deliver(db, id)), order: cashierView(await orderView(db, id)) });
        if (req.method === 'POST' && mo[2] === 'reconcile') { const r = await reconcileMarking(db, pey, id); return json(res, 200, { ok: r.ok, order: cashierView(await orderView(db, id)) }); }
      }
      return res.writeHead(404).end();
    } catch (e) {
      if (e.code === 413) return res.writeHead(413).end();
      if (e.code === 500) { console.error('error:', e.message); return json(res, 500, { error: 'error de configuración del servidor' }); }
      console.error('error:', e?.message); // never the body or credentials
      return json(res, e instanceof SyntaxError ? 400 : 502, { error: e instanceof SyntaxError ? 'JSON inválido' : 'error al hablar con pey' });
    }
  };
}

export function createAppServer(opts) {
  const handler = createHandler(opts);
  const html = (res, n) => { applyHeaders(res); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page(n)); };
  const srv = createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && path === '/') return html(res, 'cashier.html');
    if (req.method === 'GET' && /^\/pay\/[\w-]+$/.test(path)) return html(res, 'pay.html');
    if (req.method === 'GET' && path === '/voice.js') { applyHeaders(res); return res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }).end(page('voice.js')); }
    return handler(req, res);
  });
  srv.headersTimeout = 10_000; srv.requestTimeout = 15_000; // ponytail: cuts slow connections (slowloris) if something arrives without a proxy
  return srv;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const secret = process.env.PEY_WEBHOOK_SECRET;
  const pin = process.env.DEMO_PIN;
  if (!secret) throw new Error('missing PEY_WEBHOOK_SECRET');
  if (!pin) throw new Error('missing DEMO_PIN');
  const db = openDb(process.env.DATABASE_URL);
  const pey = createPeyClient();
  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? '127.0.0.1'; // only the local tunnel; never 0.0.0.0 unless explicitly decided
  const fee = Number(process.env.CARD_FEE_RATE ?? 0.03);
  createAppServer({ db, pey, secret, pin, holder: process.env.HOLDER_NAME || undefined, fee, chargeMode: process.env.CHARGE_MODE }).listen(port, host, () => console.log(`ya-cayo listening on ${host}:${port}`));
}
