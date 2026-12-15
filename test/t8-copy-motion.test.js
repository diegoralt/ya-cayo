// T8: informational text may live behind ⓘ; money and simulation notices never may. Motion must be off under reduced motion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const pages = { 'cashier.html': read('cashier.html'), 'pay.html': read('pay.html') };
const MONEY = /captura de pantalla|no pidas otro pago|no vuelvas a pagar|no entregues|devolución|por reglas, sin ia|ilustrativo|no verificad|confirmado por el servidor/i;

for (const [name, html] of Object.entries(pages)) {
  const blocks = [...html.matchAll(/<details class="[^"]*\binfo\b[^"]*"[^>]*>.*?<\/details>/gs)].map((m) => m[0]);
  test(`${name}: ⓘ blocks exist, are labelled and hold no money or simulation notice`, () => {
    assert.ok(blocks.length > 0);
    for (const b of blocks) {
      assert.match(b, /<summary (class="tag" )?aria-label="[^"]+">ⓘ[^<]*<\/summary>/, 'ⓘ summary needs aria-label');
      assert.doesNotMatch(b, MONEY, b.slice(0, 80));
    }
  });
  test(`${name}: reduced motion turns off the state fade and the press effect`, () => {
    const reduce = html.match(/@media \(prefers-reduced-motion:reduce\) \{[^\n]*\.estado > \*[^\n]*\}/)?.[0] ?? '';
    assert.match(reduce, /animation:none/);
    assert.match(reduce, /button:active:not\(:disabled\) \{ transform:none/);
  });
}
test('pay.html: the loading skeleton keeps the text for screen readers', () => {
  assert.match(pages['pay.html'], /id="estado"[^>]*>Cargando…</);
  assert.match(pages['pay.html'], /#estado:not\(\[data-k\]\) \{[^}]*color:transparent/);
});
test('cashier.html: with an empty sale the command button is big; with lines it stays secondary', () => {
  const css = pages['cashier.html'];
  assert.match(css, /#action-bar:has\(#cobrar\[hidden\]\) #mic \{ min-height:64px/);
  assert.match(css, /#action-bar:has\(#cobrar:not\(\[hidden\]\)\) #mic \{[^}]*background:#fff/);
});
test('cashier.html: the empty report offers «Hacer el primer cobro», which only opens Cobrar', () => {
  const c = pages['cashier.html'];
  assert.match(c, /id="emptyReport"><p[^>]*>Aún no hay cobros[^<]*<\/p><button[^>]*id="emptyReportCta"[^>]*>Hacer el primer cobro<\/button>/);
  assert.match(c, /\$\('emptyReportCta'\)\.onclick = \(\) => setTab\('checkout'\);/);
});
test('pay.html: a slow query keeps its explanation and shows the skeleton', () => {
  const p = pages['pay.html'];
  assert.match(p, /if \(k === 'slow'\) \$\('estado'\)\.dataset\.loading = '1'/);
  assert.match(p, /#estado\[data-loading\]::after/);
});
test('cashier.html: at 200 % zoom the bar flows only when it holds the charge buttons; the empty-sale mic stays fixed', () => {
  assert.match(pages['cashier.html'], /@media \(max-width:340px\) \{ #action-bar:not\(:has\(#cobrar\[hidden\]\)\) \{ position:static; \}/);
});
