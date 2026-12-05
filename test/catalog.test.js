import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTicket, chargeModeOf, proposeByRules, shapeProposal, MAX_DOUBTS } from '../src/catalog.js';

const live = { chargeMode: 'live' }, testMode = { chargeMode: 'test' };

test('chargeModeOf: only an explicit «live» charges the amount; missing or unknown is «test»', () => {
  assert.equal(chargeModeOf('live'), 'live');
  for (const v of [undefined, '', 'LIVE', 'prod', 'test']) assert.equal(chargeModeOf(v), 'test');
});

test('buildTicket: amount and concept come from the catalog, in cents', () => {
  assert.deepEqual(buildTicket([{ id: 'cafe', qty: 1 }, { id: 'pan', qty: 1 }], live), { concept: '1 café, 1 pan dulce', listCents: 4500, chargeCents: 4500 });
  assert.equal(buildTicket([{ id: 'jugo', qty: 2 }], live).concept, '2 jugos');
});

test('buildTicket: over the cap in «live» is rejected, never truncated; exactly the cap is accepted', () => {
  assert.equal(buildTicket([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], live).error, 'tope de la demo: $50'); // $75
  assert.equal(buildTicket([{ id: 'pan', qty: 1 }, { id: 'capu', qty: 1 }], live).error, 'tope de la demo: $50'); // $55
  assert.equal(buildTicket([{ id: 'jugo', qty: 2 }], live).chargeCents, 5000); // $50
});

test('buildTicket in «test»: the demo phrase ($75 of list) charges $0.01 and keeps the list total', () => {
  assert.deepEqual(buildTicket([{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], testMode), { concept: '2 cafés, 1 pan dulce', listCents: 7500, chargeCents: 1 });
  assert.equal(buildTicket([{ id: 'cafe', qty: 2 }]).chargeCents, 1); // no mode given = test
});

test('buildTicket rejects unknown ids, repeated ids, bad quantities and bad shapes', () => {
  const bad = [
    undefined, null, {}, [], 'cafe',
    [{ id: 'pizza', qty: 1 }], [{ id: '__proto__', qty: 1 }], [{ qty: 1 }], [null],
    [{ id: 'cafe', qty: 1 }, { id: 'cafe', qty: 1 }],
    [{ id: 'cafe', qty: 0 }], [{ id: 'cafe', qty: 21 }], [{ id: 'cafe', qty: 1.5 }], [{ id: 'cafe', qty: '2' }], [{ id: 'cafe' }],
    Array.from({ length: 11 }, () => ({ id: 'cafe', qty: 1 })),
  ];
  for (const l of bad) assert.ok(buildTicket(l, live).error, JSON.stringify(l));
});

test('buildTicket ignores any price, total or concept sent along the lines', () => {
  const t = buildTicket([{ id: 'cafe', qty: 1, priceCents: 1, amount: 0.01, concept: 'x' }], live);
  assert.deepEqual(t, { concept: '1 café', listCents: 3000, chargeCents: 3000 });
});

test('proposeByRules: quantity skips unit words; fragments split on commas and «y»', () => {
  assert.deepEqual(proposeByRules('tres piezas de pan'), { lines: [{ id: 'pan', qty: 3 }], incomplete: false, doubts: [] });
  assert.deepEqual(proposeByRules('Dos cafés y un pan dulce'), { lines: [{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], incomplete: false, doubts: [] });
  assert.deepEqual(proposeByRules('un café, 2 jugos + capuchino').lines, [{ id: 'cafe', qty: 1 }, { id: 'capu', qty: 1 }, { id: 'jugo', qty: 2 }]);
  assert.deepEqual(proposeByRules('un café y otro café').lines, [{ id: 'cafe', qty: 2 }]); // summed, never a repeated id
  // Several products in one fragment (dictation drops the «y»): each takes its own number.
  for (const t of ['dos cafés un pan', 'dos cafés con un pan']) assert.deepEqual(proposeByRules(t).lines, [{ id: 'cafe', qty: 2 }, { id: 'pan', qty: 1 }], t);
  assert.deepEqual(proposeByRules('2 jugos 1 café').lines, [{ id: 'cafe', qty: 1 }, { id: 'jugo', qty: 2 }]);
  assert.deepEqual(proposeByRules('doce cafés').lines, [{ id: 'cafe', qty: 12 }]);
  // An alias right after the same product is the same unit (Codex, PR #19); «otro» still adds one.
  for (const [t, q] of [['un café americano', 1], ['dos cafés americanos', 2], ['un pan de concha', 1], ['un café con otro café', 2]]) {
    const id = t.includes('pan') ? 'pan' : 'cafe';
    assert.deepEqual(proposeByRules(t), { lines: [{ id, qty: q }], incomplete: false, doubts: [] }, t);
  }
});

test('proposeByRules: an ambiguous quantity («dos o tres cafés») marks incomplete with a doubt', () => {
  assert.deepEqual(proposeByRules('dos o tres cafés'), { lines: [{ id: 'cafe', qty: 2 }], incomplete: true, doubts: ['cantidad ambigua de Café: confirma cuántos'] });
});

test('proposeByRules: an unknown fragment marks incomplete with a doubt; never silently dropped', () => {
  assert.deepEqual(proposeByRules('un café y una pizza'), { lines: [{ id: 'cafe', qty: 1 }], incomplete: true, doubts: ['no reconocí: «una pizza»'] });
  // an unknown product inside a fragment that also has a known one (Codex in PR #19)
  assert.deepEqual(proposeByRules('un café con una pizza'), { lines: [{ id: 'cafe', qty: 1 }], incomplete: true, doubts: ['no reconocí: «pizza»'] });
  assert.deepEqual(proposeByRules('dos cafés con torta, un pan').doubts, ['no reconocí: «torta»']);
  for (const t of ['', '   ', 'una pizza', undefined]) {
    const p = proposeByRules(t);
    assert.deepEqual([p.lines, p.incomplete, p.doubts.length], [[], true, 1], String(t));
  }
  const p = proposeByRules('25 cafés'); // out of range: a doubt, not clamped to 20
  assert.deepEqual([p.lines, p.incomplete], [[], true]);
  assert.equal(proposeByRules('a, b, c, d, e, f').doubts.length, MAX_DOUBTS);
});

test('shapeProposal: single shape; over the cap in «live» is a doubt; «test» charges $0.01', () => {
  const demo = proposeByRules('dos cafés y un pan');
  const live = shapeProposal(demo, { chargeMode: 'live' });
  assert.deepEqual(Object.keys(live).sort(), ['chargeCents', 'doubts', 'incomplete', 'lines', 'listCents', 'notice', 'source']);
  assert.deepEqual(live.lines[0], { id: 'cafe', qty: 2, name: 'Café', unitCents: 3000 });
  assert.deepEqual([live.listCents, live.chargeCents, live.incomplete, live.source], [7500, 7500, true, 'rules']);
  const t = shapeProposal(demo, { chargeMode: 'test' });
  assert.deepEqual([t.listCents, t.chargeCents, t.incomplete, t.doubts], [7500, 1, false, []]);
  assert.equal(shapeProposal(proposeByRules('pizza')).chargeCents, 0);
});
