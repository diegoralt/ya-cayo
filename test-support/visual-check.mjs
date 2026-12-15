// Render checks over Chrome DevTools (the Android emulator or any Chrome with --remote-debugging-port).
// node test-support/visual-check.mjs --cdp 9222 --base http://localhost:8099 [--zoom 2] [--out report.json]
// Wrap = a one-line label (no children, <= 30 chars) that breaks; card-style buttons are multi-line on purpose. Disabled controls are exempt from contrast.
// For each payer state and cashier tab it reports: horizontal overflow, buttons that wrap to 2+ lines, touch targets < 44 px,
// text contrast < 4.5:1 (computed against the nearest opaque ancestor background) and clipped text. Findings carry a selector. An ellipsis with the full text in `title` is deliberate, not a clip.
import { writeFileSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const cdp = arg('cdp', '9222'), base = arg('base', 'http://localhost:8099'), zoom = +arg('zoom', '1'), out = arg('out');
const pages = await (await fetch(`http://127.0.0.1:${cdp}/json`)).json();
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); pend[d.id]?.(d); };
const call = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (e) => (await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const PROBE = `(() => {
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const parse = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const p = parse(getComputedStyle(e).backgroundColor); if (p && p.a >= 0.99) return p.c; } return [255, 255, 255]; };
  const sel = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/)[0] : '')) + ' «' + (e.textContent || '').trim().slice(0, 28) + '»';
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const f = [];
  const de = document.documentElement; if (de.scrollWidth > innerWidth) f.push({ k: 'overflow', s: 'documento', d: de.scrollWidth + ' > ' + innerWidth });
  for (const b of document.querySelectorAll('button, a[href], summary, input:not([type=hidden]), [role=button]')) {
    if (!vis(b)) continue; const r = b.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) f.push({ k: 'target', s: sel(b), d: Math.round(r.width) + 'x' + Math.round(r.height) });
    if (b.tagName === 'BUTTON' && !b.children.length && b.textContent.trim().length > 2 && b.textContent.trim().length <= 30) { const lh = parseFloat(getComputedStyle(b).lineHeight) || 20; const pad = parseFloat(getComputedStyle(b).paddingTop) + parseFloat(getComputedStyle(b).paddingBottom); if (r.height - pad > lh * 1.9 + 4) f.push({ k: 'wrap', s: sel(b), d: Math.round(r.height) + 'px' }); }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) { const t = n.textContent.trim(); if (!t) continue; const e = n.parentElement; if (!e || !vis(e) || ['SCRIPT', 'STYLE'].includes(e.tagName)) continue;
    const s = getComputedStyle(e), fg = parse(s.color); if (!fg || e.closest(':disabled')) continue; const bg = bgOf(e); const L1 = lum(fg.c), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(s.fontSize), bold = parseInt(s.fontWeight) >= 700, big = size >= 24 || (size >= 18.66 && bold);
    if (ratio < (big ? 3 : 4.5) * 0.999 && getComputedStyle(e).opacity !== '0') f.push({ k: 'contrast', s: sel(e), d: ratio.toFixed(2) + ':1 (' + size + 'px)' });
    if (!e.closest('.sr') && e.scrollWidth > e.clientWidth + 1 && ['hidden', 'clip'].includes(s.overflowX) && !(s.textOverflow === 'ellipsis' && e.title)) f.push({ k: 'clipped', s: sel(e), d: e.scrollWidth + ' > ' + e.clientWidth });
  }
  return f;
})()`;
const dedupe = (arr) => [...new Map(arr.map((x) => [x.k + x.s, x])).values()];
const go = async (path) => { await call('Page.navigate', { url: base + path }); await sleep(3000); await sleep(300); };
// Zoom N is browser zoom: the CSS viewport shrinks to 1/N, like Chrome at 200 %.
if (zoom !== 1) { const w = +arg('width', '0') || await ev('innerWidth'), h = await ev('innerHeight'); await call('Emulation.setDeviceMetricsOverride', { width: Math.round(w / zoom), height: Math.round(h / zoom), deviceScaleFactor: zoom * (await ev('devicePixelRatio')), mobile: true }); }
const width = +arg('width', '0'); if (width && zoom === 1) await call('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 2, mobile: true });
const report = {};
const states = ['waiting', 'closing', 'expired', 'paid', 'duplicate', 'late', 'invalid', 'counter', 'counterExtra', 'notFound', 'long'];
for (const s of states) { await go('/pay/' + s); report['pay/' + s] = dedupe(await ev(PROBE)); }
await go('/'); report['cashier/charge'] = dedupe(await ev(PROBE));
await ev(`[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Reportes').click()`); await sleep(1500); report['cashier/reports'] = dedupe(await ev(PROBE));
await ev(`[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Productos').click()`); await sleep(1500); report['cashier/products'] = dedupe(await ev(PROBE));
await go('/'); await ev(`(()=>{const b=[...document.querySelectorAll('#app button')].find(x=>/^\\s*Café/.test(x.textContent));b?.click();b?.click();})()`); await sleep(800); report['cashier/open-sale'] = dedupe(await ev(PROBE));
// «Pagos» sheet open and expanded, and the paged lists, with 24 charges (10 to review) and 18 products.
await fetch(base + '/__many'); await go('/');
await ev(`document.getElementById('t-payments').click()`); await sleep(400); report['cashier/payments-sheet'] = dedupe(await ev(PROBE));
await ev(`document.getElementById('sheetNext').click()`); await sleep(400); report['cashier/payments-sheet-expanded'] = dedupe(await ev(PROBE));
const fit = await ev(`(() => { const d = document.getElementById('paymentsSheet'), b = document.getElementById('sheetClose').getBoundingClientRect(), r = document.querySelector('#sheetItems .s').getBoundingClientRect(); return { fitsV: d.scrollHeight <= d.clientHeight + 1, fitsH: d.scrollWidth <= d.clientWidth + 1, closeIn: b.top >= 0 && b.bottom <= innerHeight, stateIn: r.right <= innerWidth && r.left >= 0 }; })()`);
if (zoom === 1 && !(fit.fitsV && fit.fitsH && fit.closeIn && fit.stateIn)) report['cashier/payments-sheet-expanded'].push({ k: 'sheet-overflow', s: '#paymentsSheet', d: JSON.stringify(fit) }); // the sheet fits both ways at normal zoom, with the state, «Cerrar» and the counter in view
if (zoom !== 1 && !(fit.fitsH && fit.stateIn)) report['cashier/payments-sheet-expanded'].push({ k: 'sheet-overflow', s: '#paymentsSheet', d: JSON.stringify(fit) }); // at 200 % only vertical scroll is allowed (reflow)
await ev(`document.getElementById('sheetClose').click()`); await sleep(300);
await ev(`[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Reportes').click()`); await sleep(1200); report['cashier/reports-paged'] = dedupe(await ev(PROBE));
await ev(`[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Productos').click()`); await sleep(1500); report['cashier/products-paged'] = dedupe(await ev(PROBE));
let bad = 0; for (const [screen, f] of Object.entries(report)) { for (const x of f) { bad++; console.log(`${screen}\t${x.k}\t${x.s}\t${x.d}`); } }
console.log(`viewport ${await ev('innerWidth')}px · zoom ${zoom} · ${bad} hallazgos`);
if (out) writeFileSync(out, JSON.stringify(report, null, 1));
process.exit(0);
