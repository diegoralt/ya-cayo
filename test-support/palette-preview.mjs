// Renders payer and cashier screens with alternative palettes by overriding :root tokens, saving PNGs to capturas/ (ignored by git).
// node test-support/palette-preview.mjs --cdp 9222 --base http://localhost:8099
import { writeFileSync, mkdirSync } from 'node:fs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const cdp = arg('cdp', '9222'), base = arg('base', 'http://localhost:8099');
const PALETTES = {
  current: '',
  slate: '--tinta:#1b2733;--fg:#1b2733;--mut:#51606e;--bg:#eaeef2;--line:#cfd8e0;--ac:#2b5f8e;--acd:#1f4468;--info:#2b5f8e;--infobg:#e3edf6;',
  teal: '--tinta:#13262a;--fg:#13262a;--mut:#4d6165;--bg:#e8eeee;--line:#cbdadb;--ac:#0e6b6b;--acd:#0a4f4f;--info:#0e6b6b;--infobg:#dff0f0;',
};
const pages = await (await fetch(`http://127.0.0.1:${cdp}/json`)).json();
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); pend[d.id]?.(d); };
const call = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('capturas/h2', { recursive: true });
const shots = [['pay-waiting', '/pay/waiting'], ['pay-paid', '/pay/paid'], ['pay-expired', '/pay/expired'], ['cashier-charge', '/']];
for (const [name, css] of Object.entries(PALETTES)) for (const [shot, path] of shots) {
  await call('Page.navigate', { url: base + path }); await sleep(2500);
  await call('Runtime.evaluate', { expression: `document.documentElement.style.cssText += ${JSON.stringify(css)}` });
  await sleep(300);
  const r = await call('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`capturas/h2/${name}-${shot}.png`, Buffer.from(r.result.data, 'base64'));
}
console.log('listo: capturas/h2'); process.exit(0);
