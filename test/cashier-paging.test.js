// «Pagos» sheet and paging (docs/changes/2026-12-15-payments-placement-paged-lists). Hidden rows are never removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cashierPage, orderFixture } from '../test-support/cashier-page.mjs';

// 10 to review: the four incidents, «Consultando» alone and «Consultando» with each incident; plus plain paid sales.
const review = [
  { invalid: true }, { late: true }, { duplicate: true }, { extra: true }, { checking: true },
  { checking: true, invalid: true }, { checking: true, late: true }, { checking: true, duplicate: true }, { checking: true, extra: true }, { late: true, extra: true },
];
const many = () => [...review.map((c, i) => orderFixture(i + 1, c)), ...[11, 12, 13].map((id) => orderFixture(id, { status: 'paid' }))];
const sheetIds = (view) => view.$('sheetItems').children.map((li) => li.children[0].dataset.id);

test('the sheet pages by fives: 10 to review in two explicit pages, each folio opens exactly', async () => {
  const view = await cashierPage({ orders: many() });
  assert.equal(view.$('payCount').textContent, ' · 10');
  view.$('t-payments').onclick();
  assert.equal(sheetIds(view).length, 5);
  assert.equal(view.$('sheetPager').hidden, false);
  assert.equal(view.$('sheetPrev').disabled, true);
  assert.match(view.$('sheetCount').textContent, /1–5 de 10 por revisar/); // the counter is always visible
  const first = sheetIds(view);
  view.$('sheetNext').onclick();
  const second = sheetIds(view);
  assert.match(view.$('sheetCount').textContent, /6–10 de 10 por revisar/);
  assert.equal(view.$('sheetNext').disabled, true);
  assert.equal(new Set([...first, ...second]).size, 10); // every charge on exactly one page
  for (const id of second.slice(-2)) {
    const button = view.$('sheetItems').children.map((li) => li.children[0]).find((b) => b.dataset.id === id);
    assert.match(button.children[0].textContent, new RegExp('#' + id + ' '));
    await button.onclick();
    assert.equal(view.$('paymentsSheet').open, false); // opening a charge closes the sheet
    assert.match(view.$('resumen2').textContent, new RegExp('#' + id + '\\b')); // the exact folio, not a neighbour
    view.$('t-payments').onclick(); view.$('sheetNext').onclick();
  }
});

test('with 20 to review the sheet keeps five rows per page and reaches every charge', async () => {
  const orders = Array.from({ length: 20 }, (_, i) => orderFixture(i + 1, review[i % 10]));
  const view = await cashierPage({ orders });
  view.$('t-payments').onclick();
  const seen = new Set();
  for (let page = 0; page < 4; page++) {
    assert.equal(sheetIds(view).length, 5);
    sheetIds(view).forEach((id) => seen.add(id));
    if (page < 3) view.$('sheetNext').onclick();
  }
  assert.equal(seen.size, 20);
  assert.equal(view.$('sheetNext').disabled, true);
});

test('opening, expanding and closing the sheet writes nothing and never opens by itself', async () => {
  const view = await cashierPage({ orders: many() });
  assert.notEqual(view.$('paymentsSheet').open, true);
  view.$('t-payments').onclick(); view.$('sheetNext').onclick(); view.$('sheetClose').onclick();
  assert.equal(view.requests.filter((r) => r.method !== 'GET').length, 0);
});

test('a new incident arriving with the sheet open loses nothing: the counter grows and every charge stays reachable', async () => {
  const options = { orders: many() }, view = await cashierPage(options);
  view.$('t-payments').onclick(); view.$('sheetNext').onclick();
  options.orders = [orderFixture(20, { invalid: true }), ...options.orders];
  await view.refresh();
  assert.match(view.$('payCount').textContent, /11/);
  assert.match(view.$('sheetCount').textContent, /de 11 por revisar/);
  while (!view.$('sheetPrev').disabled) view.$('sheetPrev').onclick();
  const seen = new Set();
  for (let page = 0; page < 3; page++) { sheetIds(view).forEach((id) => seen.add(id)); if (!view.$('sheetNext').disabled) view.$('sheetNext').onclick(); }
  assert.equal(seen.size, 11);
});

test('the sheet has an empty state and a plain paid sale is not an item', async () => {
  const view = await cashierPage({ orders: [orderFixture(1, { status: 'paid' })] });
  view.$('t-payments').onclick();
  assert.equal(view.$('sheetEmpty').hidden, false);
  assert.equal(sheetIds(view).length, 0);
});

const listOf = (n) => Array.from({ length: n }, (_, i) => orderFixture(i + 1, { status: 'paid' }));
const visibleIds = (view, list) => view.$(list).children.filter((li) => !li.hidden).map((li) => li.children[0].dataset.id);

test('recents: 8 first, «Mostrar más» adds 8, a new row at the top and a state change hide nothing already shown', async () => {
  const options = { orders: listOf(20) }, view = await cashierPage(options);
  assert.equal(visibleIds(view, 'filas').length, 8);
  assert.match(view.$('recentMore').textContent, /8 de 20/);
  view.$('recentMore').onclick();
  const shown = visibleIds(view, 'filas');
  assert.equal(shown.length, 16);
  assert.equal(new Set(shown).size, 16);
  options.orders = [orderFixture(30, { status: 'paid' }), ...listOf(20).map((o) => (o.id === 18 ? { ...o, status: 'delivered' } : o))];
  await view.refresh();
  const after = visibleIds(view, 'filas');
  for (const id of shown) assert.ok(after.includes(id), 'still visible: ' + id);
  assert.ok(after.includes('30')); // the new one is on top
  assert.equal(view.$('filas').children.length, 21); // hidden, never removed
  view.$('t-products').onclick(); view.$('t-reports').onclick(); // leaving and coming back keeps what was revealed
  assert.deepEqual(visibleIds(view, 'filas'), after);
});

test('recents: a charge that needs review is visible even beyond the first block', async () => {
  const orders = listOf(20); orders[17] = orderFixture(18, { duplicate: true, status: 'paid' });
  const view = await cashierPage({ orders });
  assert.ok(visibleIds(view, 'filas').includes('18'));
});

const products = Array.from({ length: 18 }, (_, i) => ({ id: 'p' + (i + 1), name: 'Producto ' + (i + 1), plural: 'Productos ' + (i + 1), priceCents: 1000 + i * 100 }));

test('menu: a product with quantity never hides and the total counts every product', async () => {
  const view = await cashierPage({ catalog: products });
  const shown = () => view.$('menu').children.filter((b) => !b.hidden).map((b) => b.dataset.id);
  assert.equal(shown().length, 8);
  assert.equal(view.$('menu').children.length, 18);
  view.run("qty['p15'] = 2; paintAgent()");
  assert.ok(shown().includes('p15'));
  assert.match(view.$('menu').children[14].children[0].textContent, /2× Producto 15/);
  view.$('menuMore').onclick();
  assert.equal(shown().length >= 16, true);
});

test('editor: saving with hidden rows sends all 18 products with their ids and only the edited price changes', async () => {
  const puts = [], view = await cashierPage({ catalog: products, send: async (url, init) => { if (url === '/api/catalog' && init.method === 'PUT') { puts.push(JSON.parse(init.body)); return { code: 200, body: { version: 1 } }; } } });
  await view.run('editCatalog()');
  const rows = view.$('filasCatalogo').children;
  assert.equal(rows.length, 18);
  assert.equal(rows.filter((r) => !r.hidden).length, 8);
  assert.equal(view.$('catalogMore').hidden, false);
  rows[14].children[1].value = '99'; view.$('filasCatalogo').oninput({ target: { closest: () => rows[14] } }); // an edit on a hidden-by-position row
  view.run('paintCatalogEditor()');
  assert.equal(rows[14].hidden, false); // an edited row never hides
  await view.run('saveCatalog()');
  assert.equal(puts.length, 1);
  assert.equal(puts[0].items.length, 18);
  assert.deepEqual(puts[0].items.map((i) => i.id), products.map((p) => p.id));
  const changed = puts[0].items.filter((it, i) => it.priceCents !== products[i].priceCents);
  assert.deepEqual(changed.map((i) => [i.id, i.priceCents]), [['p15', 9900]]);
});

// The money phrases must be visible in the detail of the affected charge, not only somewhere in the HTML.
test('each incident shows its money phrase in the detail of its own charge', async () => {
  const cases = [
    [{ invalid: true }, [/No entregues hasta ver la confirmación/, /Devolución: registro manual/]],
    [{ late: true }, [/No entregues hasta decidirlo a mano/, /registro manual/]],
    [{ status: 'paid', duplicate: true }, [/No pidas otro pago/, /Pago duplicado/]],
    [{ extra: true }, [/Devolución: registro manual/]],
    [{ status: 'delivered', duplicate: true }, [/No pidas otro pago/, /Pago duplicado/]],
  ];
  for (const [flags, phrases] of cases) {
    const view = await cashierPage({ orders: [orderFixture(1, flags)] });
    await view.run('openOrder(1)');
    const text = view.$('estado').textContent;
    for (const re of phrases) assert.match(text, re, JSON.stringify(flags));
  }
});

test('recents: the row with focus stays visible after it stops needing review', async () => {
  const options = { orders: listOf(20).map((o) => (o.id === 18 ? orderFixture(18, { checking: true }) : o)) }, view = await cashierPage(options);
  assert.ok(visibleIds(view, 'filas').includes('18')); // «Consultando» keeps it visible
  view.$('filas').children[17].children[0].focus();
  options.orders = listOf(20); // #18 now plain paid: no longer «por revisar»
  await view.refresh();
  assert.ok(visibleIds(view, 'filas').includes('18'));
  assert.equal(view.run('document.activeElement.dataset.id'), '18'); // and it still has the focus
});

test('editor: deleting or adding a product updates the visible counter at once', async () => {
  const view = await cashierPage({ catalog: products });
  await view.run('editCatalog()');
  assert.match(view.$('catalogMore').textContent, /8 de 18/);
  view.$('filasCatalogo').children[0].children[2].onclick(); // ✕ on the first product
  assert.match(view.$('catalogMore').textContent, /\b8 de 17/); // the next row takes its place
  view.$('agregarProducto').onclick(); // a new row is always visible
  assert.match(view.$('catalogMore').textContent, /\b9 de 18/);
});

test('editor: a product taken out by voice stays visible, struck, even beyond the first block', async () => {
  const view = await cashierPage({ catalog: products });
  await view.run('editCatalog()');
  const row = view.$('filasCatalogo').children[14];
  assert.equal(row.hidden, true); // product 15 starts outside the first block
  await view.run("applyVoice('quita Producto 15')");
  assert.equal(row.dataset.removed, '1');
  assert.equal(row.hidden, false); // the pending removal and its undo button are in view
});

test('the sheet page follows the folio that has the focus when a new incident arrives', async () => {
  const options = { orders: many() }, view = await cashierPage(options);
  view.$('t-payments').onclick(); view.$('sheetNext').onclick();
  const last = view.$('sheetItems').children.at(-1).children[0];
  last.focus(); // the last folio of page 2
  const id = last.dataset.id;
  options.orders = [orderFixture(30, { invalid: true }), ...options.orders];
  await view.refresh();
  assert.equal(view.run('document.activeElement.dataset.id'), id); // still focused, now on the page that holds it
  assert.ok(sheetIds(view).includes(id));
});
