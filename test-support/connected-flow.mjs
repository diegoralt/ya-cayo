// Connected walkthrough on the emulator (CDP): cashier creates a charge, the payer page shows the same holder and amount, a paid status shows on both.
// node test-support/connected-flow.mjs --cdp 9222 --base http://localhost:8099   (fixture running)
import { writeFileSync, mkdirSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const cdp = arg('cdp', '9222'), base = arg('base', 'http://localhost:8099');
const pages = await (await fetch(`http://127.0.0.1:${cdp}/json`)).json();
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); pend[d.id]?.(d); };
const call = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (e) => (await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const go = async (p) => { await call('Page.navigate', { url: base + p }); await sleep(3000); };
const shot = async (n) => { mkdirSync('capturas/flow', { recursive: true }); writeFileSync(`capturas/flow/${n}.png`, Buffer.from((await call('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); };
const out = [];
await fetch(base + '/__reset');
await go('/');
await ev(`(()=>{const b=[...document.querySelectorAll('#menu button')].find(x=>/Café/.test(x.getAttribute('aria-label')));b.click();b.click();})()`); await sleep(500);
await ev(`document.getElementById('cobrar').click()`); await sleep(2500);
const cashier = await ev(`({amount:document.getElementById('resumen').textContent, concept:document.getElementById('resumen2').textContent, holder:document.getElementById('businessName').textContent, status:document.getElementById('estado').textContent, detailVisible:!document.getElementById('detalle').hidden})`);
out.push(['caja · cobro creado', cashier]); await shot('1-caja-cobro');
const o = await (await fetch(base + '/api/orders')).json(); const mine = o[0];
await go('/pay/' + mine.token);
const payer = await ev(`({holder:document.getElementById('titular').textContent, amount:document.getElementById('monto').textContent, status:document.getElementById('estado').textContent})`);
out.push(['pagador · pendiente', payer]); await shot('2-pagador-pendiente');
await fetch(`${base}/__pay?id=${mine.id}&status=paid`); await go('/pay/' + mine.token);
out.push(['pagador · pagado', await ev(`({holder:document.getElementById('titular').textContent, amount:document.getElementById('monto').textContent, status:document.getElementById('estado').textContent})`)]); await shot('3-pagador-pagado');
await go('/'); await sleep(1500);
out.push(['caja · pagado', await ev(`({inbox:document.getElementById('inboxSummary').textContent, items:document.getElementById('paymentInboxItems').textContent})`)]); await shot('4-caja-pagado');
for (const [k, v] of out) console.log(k, JSON.stringify(v));
// Gate: the same amount and holder on both sides, and the states in order. Exits 1 on any mismatch.
const num = (t) => String(t).replace(/[^0-9.]/g, ''), [c1, p1, p2, c2] = out.map((x) => x[1]);
const fails = [];
if (num(c1.amount) !== num(p1.amount)) fails.push(`importe caja ${c1.amount} != pagador ${p1.amount}`);
if (num(p1.amount) !== num(p2.amount)) fails.push(`importe pagador cambió ${p1.amount} -> ${p2.amount}`);
if (c1.holder !== p1.holder || p1.holder !== p2.holder) fails.push('titular distinto');
if (!/Esperando/.test(p1.status)) fails.push('pagador pendiente sin «Esperando»');
if (!/Ya cayó tu pago/.test(p2.status)) fails.push('pagador pagado sin «Ya cayó tu pago»');
if (!new RegExp(`#${mine.id}[^#]*Pagado`).test(c2.items)) fails.push('el cobro #'+mine.id+' no figura «Pagado» en la bandeja');
if (fails.length) { console.error('FALLA: ' + fails.join(' · ')); process.exit(1); }
process.exit(0);
