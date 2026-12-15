// Design tokens: same :root in cashier and payer, and text/control colour pairs keep their contrast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const root = (html) => html.match(/:root\s*\{([^}]*)\}/)[1].trim();
const full = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h);
const tokens = (css) => Object.fromEntries([...css.matchAll(/--([a-z]+):\s*(#[0-9a-fA-F]{3,6})\b/g)].map((m) => [m[1], full(m[2])]));
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('cashier and payer share the same tokens', () => {
  assert.equal(root(read('cashier.html')), root(read('pay.html')));
});

test('text pairs reach 4.5:1 and the accent control 3:1', () => {
  const t = tokens(root(read('cashier.html')));
  const text = [['fg', 'bg'], ['fg', 'papel'], ['mut', 'bg'], ['mut', 'papel'], ['ok', 'okbg'], ['warn', 'warnbg'], ['bad', 'badbg'], ['info', 'infobg']];
  for (const [f, b] of text) assert.ok(ratio(t[f], t[b]) >= 4.5, `${f} on ${b}: ${ratio(t[f], t[b]).toFixed(2)}`);
  for (const [f, b] of [['papel', 'ac'], ['ac', 'bg'], ['infoln', 'infobg'], ['okln', 'okbg'], ['warnln', 'warnbg'], ['badln', 'badbg'], ['ctl', 'papel']]) assert.ok(ratio(t[f], t[b]) >= 3, `${f} on ${b}: ${ratio(t[f], t[b]).toFixed(2)}`);
});

test('state, input and disabled rules consume the border tokens (no leftover hex)', () => {
  for (const f of ['cashier.html', 'pay.html']) {
    const html = read(f);
    for (const [cls, tok] of [['e-info', 'infoln'], ['e-ok', 'okln'], ['e-warn', 'warnln'], ['e-bad', 'badln']]) assert.match(html, new RegExp(`\\.${cls} \\{[^}]*border-color:var\\(--${tok}\\)`), `${f} .${cls}`);
    assert.doesNotMatch(html.replace(/:root\s*\{[^}]*\}/, ''), /border[a-z-]*:[^;}]*#(7fcfae|e6c36b|e49a9d|b8b3ee|8c86a6)/, f);
  }
});
