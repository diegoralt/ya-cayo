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
// T8: a notice is only visible if it renders and no closed <details> hides it (ⓘ must never hide money or simulation notices).
const SEEN = `(sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !(e.closest('details:not([open])') && !e.closest('summary')); }`;
const seen = (sel) => ev(`(${SEEN})(${JSON.stringify(sel)})`);
const vfails = [];
await fetch(base + '/__reset');
await go('/');
const mic0 = await ev(`(()=>{const r=document.getElementById('mic').getBoundingClientRect();return {h:Math.round(r.height),w:Math.round(r.width),vw:innerWidth}})()`);
const micIn = await ev(`document.getElementById('mic').getBoundingClientRect().bottom <= innerHeight`); if (!micIn) vfails.push('cuenta vacía: «Hablar» fuera de la pantalla');
if (!(mic0.h >= 60 && mic0.w >= mic0.vw * 0.8)) vfails.push('cuenta vacía: «Hablar» no es grande ' + JSON.stringify(mic0));
await ev(`(()=>{const b=[...document.querySelectorAll('#menu button')].find(x=>/Café/.test(x.getAttribute('aria-label')));b.click();b.click();})()`); await sleep(500);
await ev(`document.getElementById('cobrar').click()`); await sleep(2500);
const cashier = await ev(`({amount:document.getElementById('resumen').textContent, concept:document.getElementById('resumen2').textContent, holder:document.getElementById('businessName').textContent, status:document.getElementById('estado').textContent, detailVisible:!document.getElementById('detalle').hidden})`);
out.push(['caja · cobro creado', cashier]);
if (!(await seen('#estado small')) || !/captura de pantalla no cuenta como pago/.test(await ev(`document.getElementById('estado').textContent`))) vfails.push('caja en espera: aviso de captura no visible'); await shot('1-caja-cobro');
// T8 motion (Codex P2): real computed styles under both preferences, and a repaint without a state change must not restart the fade.
const anim = () => ev(`getComputedStyle(document.querySelector('#estado > *')).animationName`);
if ((await anim()) !== 't8fade') vfails.push('movimiento normal: el fundido de estado no está activo');
await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
if ((await anim()) !== 'none') vfails.push('movimiento reducido: el fundido sigue activo');
await call('Emulation.setEmulatedMedia', { features: [] });
await ev(`document.querySelector('#estado > *').dataset.keep = '1'`); await sleep(4000);
if (!(await ev(`!!document.querySelector('#estado > [data-keep]')`))) vfails.push('un repintado sin cambio de estado reconstruyó el estado (reinicia el fundido)');
const o = await (await fetch(base + '/api/orders')).json(); const mine = o[0];
await go('/pay/' + mine.token);
const payer = await ev(`({holder:document.getElementById('titular').textContent, amount:document.getElementById('monto').textContent, status:document.getElementById('estado').textContent})`);
out.push(['pagador · pendiente', payer]);
if (!(await seen('#estado small')) || !/captura de pantalla no cuenta como pago/.test(payer.status)) vfails.push('pagador en espera: aviso de captura no visible');
if (!(await seen('#ayudaMas > summary'))) vfails.push('pagador: ⓘ de ayuda no visible'); await shot('2-pagador-pendiente');
// ⓘ close behaviour (Codex P2): Escape closes and returns focus to the summary; a tap outside closes; a tap inside keeps it open.
await go('/');
const info = await ev(`(() => { const d = document.querySelector('details.info'); d.hidden = false; for (let p = d.parentElement; p; p = p.parentElement) p.hidden = false; const s = d.querySelector('summary'); d.open = true; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); const esc = { closed: !d.open, focus: document.activeElement === s };
  d.open = true; d.querySelector('p').click(); const inside = d.open; document.body.click(); return { esc, inside, outside: !d.open }; })()`);
if (!(info.esc.closed && info.esc.focus)) vfails.push('ⓘ: Escape no cierra o no devuelve el foco ' + JSON.stringify(info.esc));
if (!info.inside) vfails.push('ⓘ: un toque dentro lo cerró');
if (!info.outside) vfails.push('ⓘ: un toque fuera no lo cerró');
await fetch(`${base}/__pay?id=${mine.id}&status=paid`); await go('/pay/' + mine.token);
out.push(['pagador · pagado', await ev(`({holder:document.getElementById('titular').textContent, amount:document.getElementById('monto').textContent, status:document.getElementById('estado').textContent})`)]); await shot('3-pagador-pagado');
await go('/'); await sleep(1500); await ev(`document.getElementById('t-reports').click()`); await sleep(300);
out.push(['caja · pagado', await ev(`({inbox:'recientes', items:document.getElementById('filas').textContent})`)]); await shot('4-caja-pagado');
// «Pagos» sheet and paging (docs/changes/2026-12-15-payments-placement-paged-lists): 24 charges, 10 to review, 18 products.
await fetch(base + '/__many'); await go('/'); await sleep(1500);
const logStart = (await (await fetch(base + '/__log')).json()).length; // writes before this point are legitimate
const txt = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).textContent`);
const shownCount = (sel) => ev(`[...document.querySelector(${JSON.stringify(sel)}).children].filter(e => !e.hidden).length`);
const sheetOpen = () => ev(`document.getElementById('paymentsSheet').open`);
if (!/20/.test(await txt('#payCount'))) vfails.push('«Pagos»: el contador no dice 20');
if (await sheetOpen()) vfails.push('«Pagos»: la hoja se abrió sola');
const paymentsBox = await ev(`(() => { const r = document.getElementById('t-payments').getBoundingClientRect(); return { h: r.height, w: r.width, inView: r.bottom <= innerHeight && r.top >= 0 }; })()`);
if (!(paymentsBox.h >= 44 && paymentsBox.inView)) vfails.push('«Pagos»: botón fuera de pantalla o menor de 44 px ' + JSON.stringify(paymentsBox));
for (const tab of ['t-checkout', 't-reports', 't-products']) {
  await ev(`document.getElementById('${tab}').click()`); await sleep(400);
  await ev(`document.getElementById('t-payments').click()`); await sleep(200);
  if (!(await sheetOpen())) vfails.push(`«Pagos» desde ${tab}: no abre`);
  if ((await shownCount('#sheetItems')) !== 5) vfails.push(`«Pagos» desde ${tab}: no muestra 5 filas`);
  await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(200);
  if (await sheetOpen()) vfails.push(`«Pagos» desde ${tab}: Escape no cierra`);
  if (!(await ev(`document.activeElement === document.getElementById('t-payments')`))) vfails.push(`«Pagos» desde ${tab}: el foco no vuelve al botón`);
}
await ev(`document.getElementById('t-payments').click()`); await sleep(200);
const fits = async (label) => { const fit = await ev(`(() => { const d = document.getElementById('paymentsSheet'), b = document.getElementById('sheetClose').getBoundingClientRect(), r = document.querySelector('#sheetItems .s').getBoundingClientRect(); return { fitsV: d.scrollHeight <= d.clientHeight + 1, fitsH: d.scrollWidth <= d.clientWidth + 1, closeIn: b.top >= 0 && b.bottom <= innerHeight, stateIn: r.right <= innerWidth && r.left >= 0, count: document.getElementById('sheetCount').textContent }; })()`);
  if (!(fit.fitsV && fit.fitsH && fit.closeIn && fit.stateIn && /de 20/.test(fit.count))) vfails.push(`«Pagos» ${label}: la hoja se desplaza, se ensancha o oculta monto/estado/«Cerrar» ` + JSON.stringify(fit)); };
for (let page = 1; page <= 4; page++) { await fits('página ' + page); if (page < 4) { await ev(`document.getElementById('sheetNext').click()`); await sleep(150); } }
if (!(await ev(`document.getElementById('sheetNext').disabled`))) vfails.push('«Pagos»: la última página debería deshabilitar «Siguiente»');
for (let i = 0; i < 4; i++) { if (await ev(`!!document.querySelector('#sheetItems [data-id="10"]')`)) break; await ev(`document.getElementById('sheetPrev').click()`); await sleep(150); }
await ev(`document.querySelector('#sheetItems [data-id="10"]').click()`); await sleep(1200);
if (await sheetOpen()) vfails.push('«Pagos»: abrir un cobro no cierra la hoja');
if (!/#10\b/.test(await txt('#resumen2'))) vfails.push('«Pagos»: abrió otro folio, no el #10');
if (!(await ev(`document.activeElement === document.getElementById('detalle')`))) vfails.push('«Pagos»: el foco no pasa al detalle');
await ev(`document.getElementById('t-reports').click()`); await sleep(400);
if ((await shownCount('#filas')) !== 20) vfails.push('recientes: se esperaban 20 visibles (todas las por revisar, aunque pasen del primer bloque)');
await ev(`document.getElementById('recentMore').click()`); await sleep(200);
if ((await shownCount('#filas')) !== 24) vfails.push('recientes: «Mostrar más» no revela las 4 ventas normales restantes');
await go('/'); // a charge on screen takes the sale form's place on a narrow screen
await ev(`document.getElementById('t-checkout').click()`); await sleep(500);
for (let i = 0; i < 2; i++) await ev(`(() => { const m = document.getElementById('menuMore'); m.focus(); m.click(); })()`);
if (!(await ev(`!!document.activeElement.closest('#menu')`))) vfails.push('menú: al revelar el último bloque el foco se perdió');
await ev(`document.getElementById('t-products').click()`); await sleep(1500);
if ((await shownCount('#filasCatalogo')) !== 8) vfails.push('editor: no muestra 8 de 18');
if ((await ev(`document.getElementById('filasCatalogo').children.length`)) !== 18) vfails.push('editor: faltan filas en el DOM (deben ser 18, ocultas no quitadas)');
const reqs = await (await fetch(base + '/__log')).json();
if (reqs.slice(logStart).some((l) => /^(PUT|POST) /.test(l))) vfails.push('escrituras inesperadas al abrir, expandir o cerrar: ' + reqs.slice(logStart).filter((l) => /^(PUT|POST) /.test(l)).join(', '));
for (const [k, v] of out) console.log(k, JSON.stringify(v));
// Gate: the same amount and holder on both sides, and the states in order. Exits 1 on any mismatch.
const num = (t) => String(t).replace(/[^0-9.]/g, ''), [c1, p1, p2, c2] = out.map((x) => x[1]);
const fails = [...vfails];
if (num(c1.amount) !== num(p1.amount)) fails.push(`importe caja ${c1.amount} != pagador ${p1.amount}`);
if (num(p1.amount) !== num(p2.amount)) fails.push(`importe pagador cambió ${p1.amount} -> ${p2.amount}`);
if (c1.holder !== p1.holder || p1.holder !== p2.holder) fails.push('titular distinto');
if (!/Esperando/.test(p1.status)) fails.push('pagador pendiente sin «Esperando»');
if (!/Ya cayó tu pago/.test(p2.status)) fails.push('pagador pagado sin «Ya cayó tu pago»');
if (!new RegExp(`#${mine.id}[^#]*Pagado`).test(c2.items)) fails.push('el cobro #'+mine.id+' no figura «Pagado» en la bandeja');
if (fails.length) { console.error('FALLA: ' + fails.join(' · ')); process.exit(1); }
process.exit(0);
