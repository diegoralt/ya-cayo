// OB-06: CoDi, cash and transfer weigh the same: one group, same button style, no accent button among them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');

test('the three payment methods share one group and one style', () => {
  const group = html.match(/<div id="payMethods">([\s\S]*?)<\/div>\s*<\/div>/)?.[1] ?? '';
  const buttons = [...group.matchAll(/<button([^>]*)>/g)].map((m) => m[1]);
  assert.equal(buttons.length, 3);
  for (const id of ['cobrar', 'efectivo', 'transferencia']) assert.ok(buttons.some((b) => b.includes(`id="${id}"`)), id);
  for (const b of buttons) assert.doesNotMatch(b, /class=/, 'no accent or size class on any of the three');
  assert.match(html, /Registrado en \$\{method === 'cash' \? 'efectivo' : 'transferencia'\}, sin verificar/); // recording a manual method says it is unverified
});
