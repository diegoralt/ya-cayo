import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cashierPage, orderFixture } from '../test-support/cashier-page.mjs';

test('the payments sheet opens from every tab and lists only what needs review', async () => {
  const view = await cashierPage({ orders: [orderFixture(1, { status: 'paid' }), orderFixture(2, { invalid: true }), orderFixture(3, { status: 'paid', duplicate: true }), orderFixture(4, { checking: true })] });
  for (const id of ['t-checkout', 't-products', 't-reports']) {
    view.$(id).onclick();
    assert.equal(view.$('payCount').textContent, ' · 3'); // 2 incidents + 1 «Consultando»; the plain paid sale is not counted
    view.$('t-payments').onclick();
    const text = view.$('sheetItems').textContent;
    assert.doesNotMatch(text, /#1/); // a normal paid sale lives in the recent list, not here
    for (const n of [2, 3, 4]) assert.match(text, new RegExp('#' + n));
    assert.match(text, /Consultando/);
    view.$('sheetClose').onclick();
    assert.equal(view.$('paymentsSheet').open, false);
  }
  assert.equal(view.requests.filter(r => r.method === 'POST' || r.method === 'PUT').length, 0); // opening and closing never writes
});

test('equal amounts keep their folio and concept when selecting a charge', async () => {
  const options = {
    orders: [
      orderFixture(10),
      orderFixture(11),
      orderFixture(12)
    ]
  }
  
  const view = await cashierPage(options)
  await view.refresh()
  
  const waitingCharges = view.$('waiting-charges')
  assert.equal(waitingCharges.children.length, 3, 'waiting-charges should have 3 children')
  
  for (let i = 0; i < 3; i++) {
    const child = waitingCharges.children[i]
    const orderId = i + 10 // Assuming IDs 10, 11, 12 based on fixture defaults
    assert.ok(child.textContent.includes(`#${orderId}`), `Child ${i} should contain #${orderId}`)
    assert.ok(child.textContent.includes('Café'), `Child ${i} should contain Café`)
    assert.ok(child.textContent.includes('$30.00'), `Child ${i} should contain $30.00`)
    
    await child.onclick()
    
    const resumen2 = view.$('resumen2')
    assert.ok(resumen2.textContent.includes(`#${orderId}`), `resumen2 should contain #${orderId}`)
  }
  assert.equal(view.requests.filter(r => r.method === 'POST').length, 0);
})


test('newer server facts survive an older listing', async () => {
const options = { orders: [orderFixture(1, { status: 'paid', ver: 2 })] };
const view = await cashierPage(options);
await view.run('openOrder(1)');
options.orders = [orderFixture(1, { status: 'pending', ver: 1 })];
await view.refresh();
assert.equal(view.$('sello').hidden, false);
assert.equal(view.$('qr').hidden, true);
assert.match(view.$('estado').textContent, /confirmado/);

options.orders = [orderFixture(1, { status: 'paid', duplicate: true, ver: 3 })];
await view.refresh();
assert.equal(view.$('payCount').textContent, ' · 1'); // the duplicate now counts as «por revisar»
assert.match(view.$('estado').textContent, /Pago duplicado/);
});

test('Catalog Save Flow with Write Lock Simulation', async () => {
  let writes = 0;
  let unavailable = false;

  const options = {
    send: async (url, init) => {
      if (url !== '/api/catalog') return;
      if (init.method === 'PUT') {
        writes++;
        unavailable = true;
        return { code: 200, body: {} };
      }
      if (unavailable) return { code: 503, body: {} };
    }
  };

  const view = await cashierPage(options);
  await view.run("editCatalog()");
  
  const row = view.$("filasCatalogo").children[0];
  row.children[1].value = "35";
  view.$("filasCatalogo").oninput();

  const saveResult1 = await view.run("saveCatalog()");
  assert.equal(saveResult1, false, "First save should return false");
  
  assert.equal(writes, 1, "writes should be 1");
  assert.equal(view.$("catalogFields").disabled, true, "catalogFields should be disabled");
  assert.equal(view.$("catalogNotice").hidden, false, "catalogNotice should be visible");
  assert.match(view.$("catalogNotice").textContent, /guardados.*Falta cargar/, "Notice text should match regex");

  unavailable = false;

  const saveResult2 = await view.run("saveCatalog()");
  assert.equal(saveResult2, true, "Second save should return true");

  assert.equal(writes, 1, "writes should still be 1");
  assert.equal(view.$("catalogFields").disabled, false, "catalogFields should be enabled");
  assert.equal(view.$("catalogNotice").hidden, false, "catalogNotice should be visible");
  assert.match(view.$("catalogNotice").textContent, /guardados/, "Notice text should match regex");
});

test('open sale blocks catalog save and preserves its draft', async () => {
const view = await cashierPage();
await view.run("editCatalog()");
const row = view.$("filasCatalogo").children[0];
row.children[1].value = "35";
view.$("filasCatalogo").oninput();
view.run("qty={cafe:1};paintAgent()");
assert.equal(await view.run("saveCatalog()"), false);
assert.equal(view.requests.filter(r => r.method === "PUT").length, 0);
assert.equal(row.children[1].value, "35");
assert.equal(view.$("catalogOpenNotice").hidden, false);
});
test('catalog editor stays frozen throughout the write', async () => {
let release;
const view2 = await cashierPage({
  send: async (url, init) => {
    if (url === "/api/catalog" && init.method === "PUT") {
      return new Promise(resolve => {
        release = () => resolve({ code: 200, body: {} });
      });
    }
  }
});
await view2.run("editCatalog()");
const saving = view2.run("saveCatalog()");
await new Promise(setImmediate);
assert.equal(view2.$("catalogFields").disabled, true);
const count = view2.$("filasCatalogo").children.length;
view2.$("agregarProducto").onclick();
assert.equal(view2.$("filasCatalogo").children.length, count);
release();
await saving;
assert.equal(view2.$("catalogFields").disabled, false);
assert.equal(view2.$("catalogNotice").hidden, false);
assert.match(view2.$("catalogNotice").textContent, /guardados/);
});

test('report opens a historic exception using its exact folio', async () => {
let requested = false;
const view = await cashierPage({
  exceptions: [{
    type: 'invalid',
    cents: 2000,
    concept: 'Anterior',
    orderId: 99
  }],
  send: async (url, init) => {
    if (url === '/api/orders/99') {
      requested = true;
      return { code: 200, body: orderFixture(99, { invalid: true }) };
    }
  }
});

view.$('t-reports').onclick();
await view.run('paintDay()');

function find(node) {
  if (node.textContent === 'Ver cobro #99') return node;
  for (const child of node.children ?? []) {
    const result = find(child);
    if (result) return result;
  }
  return null;
}

const getbutton = find(view.$('corteDatos'));
assert.ok(getbutton);
await getbutton.onclick();
assert.ok(requested);
assert.match(view.$('resumen2').textContent, /#99/);
assert.equal(view.requests.filter(r => r.method === 'POST').length, 0);


});
test('missing historic charge gives an explicit recovery message', async () => {
const view = await cashierPage({send: async (url) => {
if (url === '/api/orders/99') return {code:404, body:{}};
}});
await view.run('openOrder(99)');
assert.equal(view.$('navigationNotice').hidden, false);
assert.match(view.$('navigationNotice').textContent, /No pudimos abrir.*#99/);
assert.equal(view.requests.filter(r => r.method === 'POST').length, 0);


});
test('late sharing result belongs to its original charge', async () => {
let done;
const view = await cashierPage({orders: [orderFixture(1),orderFixture(2)], navigator: {clipboard: {writeText: () => new Promise(resolve => {done=resolve;})}}});
await view.run('openOrder(1)');
const sharing = view.$('compartir').onclick();
await new Promise(setImmediate);
await view.run('openOrder(2)');
done();
await sharing;
assert.match(view.$('resumen2').textContent, /#2/);
assert.doesNotMatch(view.$('info').textContent, /#1/);

await view.run('openOrder(1)');
assert.match(view.$('info').textContent, /#1.*copiado/);
});

    test('should handle empty catalogue and request counts', async () => {
        const view = await cashierPage({ catalog: [] });
        
        const before = view.requests.filter(r => r.url === '/api/catalog').length;
        
        await view.refresh();
        await view.refresh();
        
        const after = view.requests.filter(r => r.url === '/api/catalog').length;
        assert.strictEqual(before, after);

        const agresElement = view.$('agres');
        const button = agresElement.children.find(node => node.textContent === 'Ir a productos');
        
        assert.ok(button, "Button 'Ir a productos' should exist");
        
        if (button) {
            button.onclick();
        }

        const currentTab = view.run('tab');
        assert.strictEqual(currentTab, 'products');
    });

test('boot cashierPage with internal error', async () => {
  const view = await cashierPage({
    send: async (url, init) => {
      if (url === '/api/orders' && init.method === 'POST') return { code: 503, body: { error: 'internalexample' } };
    }
  });
  view.$('menu').children[0].onclick();
  await view.$('cobrar').onclick();
  assert(view.$('saleNotice').hidden === false);
  assert(view.$('saleNotice').textContent.match(/No pudimos/));
  assert(!view.$('saleNotice').textContent.match(/internalexample/));
  view.$('t-products').onclick();
  assert(view.$('saleNotice').hidden === true);
  view.$('t-checkout').onclick();
  assert(view.$('saleNotice').hidden === false);
  view.$('menu').children[0].onclick();
  assert(view.$('saleNotice').hidden === true);
  assert(view.run('ticketLines()[0].qty') === 2);
  const announcement = view.run("creationAnnouncement(null, 'codi')");
  assert.match(announcement, /No pudimos confirmar/);
  assert.doesNotMatch(announcement, /QR.*pantalla/);
});


test('catalog conflict preserves edited prices and requires a new confirmation', async () => {

let writes = 0;
let changed = false;

const view = await cashierPage({
  send: async (url, init) => {
    if (url !== '/api/catalog') return;

    if (init.method === 'PUT') {
      writes++;
      if (writes === 1) {
        changed = true;
        return { code: 409, body: { error: 'catalog_changed' } };
      }
      return { code: 200, body: {} };
    }

    if (changed) {
      return {
        code: 200,
        body: {
          version: 2,
          chargeMode: 'live',
          items: [{ id: 'cafe', name: 'Café', priceCents: 4000 }],
          agent: { ai: false }
        }
      };
    }
    

  }
});

await view.run('editCatalog()');

const row = view.$('filasCatalogo').children[0];

row.children[1].value = '35';
view.$('filasCatalogo').oninput();

await assert.equal(await view.run("saveCatalog()"), false);
await assert.equal(row.children[1].value, "35");
await assert.match(view.$('catalogNotice').textContent, /Conservamos tu borrador/);
await assert.match(view.$('resumenCambios').textContent, /40/);
await assert.equal(await view.run("saveCatalog()"), true);
await assert.equal(view.requests.filter(r => r.method === 'PUT').at(-1).body.version, 2);
await assert.equal(view.requests.filter(r => r.method === 'PUT').at(-1).body.items[0].priceCents, 3500);

});

test('editor initialGET race', async () => {
  let respond, delayed = false;
  const options = {};
  options.send = (url, init) => {
    if (delayed && url === '/api/catalog' && !init.method) {
      return new Promise(resolve => respond = () => resolve({
        code: 200,
        body: {
          items: [{ id: 'cafe', name: 'Café', priceCents: 4000 }],
          version: 2,
          chargeMode: 'live',
          agent: { ai: false }
        }
      }));
    }
    return;
  };

  const view = await cashierPage(options);
  await view.run('editCatalog()');
  delayed = true;
  const loading = view.run('editCatalog()');
  await new Promise(setImmediate);
  let row = view.$('filasCatalogo').children[0];
  row.children[1].value = '35';
  view.$('filasCatalogo').oninput();
  respond();
  await loading;
  assert.strictEqual(row.children[1].value, '35');
  assert.strictEqual(view.$('filasCatalogo').children.length, 1);
});

test('late historic navigation', async () => {
  let respond;
  const options = {orders: [orderFixture(1)]};
  options.send = (url, init) => {
    if (url === '/api/orders/99') {
      return new Promise(resolve => respond = () => resolve({
        code: 200,
        body: orderFixture(99)
      }));
    }
    return;
  };

  const view = await cashierPage(options);
  const request = view.run('openOrder(99)');
  await new Promise(setImmediate);
  await view.run('openOrder(1)');
  respond();
  await request;
  assert.doesNotMatch(view.$('resumen2').textContent, /#99/);
  assert.match(view.$('resumen2').textContent, /#1/);
  assert.strictEqual(view.requests.find(req => req.url === '/api/orders/99').method, 'GET');
});

test('same PNG is really retried and repeated image failure keeps recovery visible', async () => {
// Test 1: QR reassign same PNG
let sourceWrites = 0;
const order = orderFixture(1, { qr_image: 'AAAA' });
const view = await cashierPage({ orders: [order], send: async (url) => {
  if (url === '/api/orders/1') return { code: 200, body: order };
} });
Object.defineProperty(view.$('qr'), 'src', { configurable: true, set(value) { sourceWrites++; }, get() { return 'data:image/png;base64,AAAA'; } });
view.$('qr').dataset.s = '';
await view.run('openOrder(1)');
assert(sourceWrites === 1);
view.$('qr').onerror();
assert(view.$('qr').hidden === true);
await view.$('reloadQr').onclick();
assert.equal(sourceWrites, 2);
assert.equal(view.$('qr').hidden, true);
view.$('qr').onload();
assert.equal(view.$('qr').hidden, false);
view.$('qr').onerror();
assert(view.$('qr').hidden === true && view.$('reloadQr').hidden === false);
assert.equal(view.requests.filter(r=>r.method==='POST').length,0);


});
test('late catalogue response cannot roll back saved menu prices', async () => {

let oldReply, hold = false, saved = false;
const options = {};
options.send = async (url, init) => {
  if (url !== '/api/catalog') return;
  if (url === '/api/catalog' && init.method === 'PUT') {
    saved = true;
    return { code: 200, body: {} };
  }
  if (saved) {
    return { code: 200, body: { version: 1, chargeMode: 'live', agent: { ai: false }, items: [{ id: 'cafe', name: 'Café', priceCents: 3500 }] } };
  }
  if (hold) {
    return new Promise(resolve => oldReply = () => resolve({code:200,body:{version:0,chargeMode:'live',agent:{ai:false},items:[{id:'cafe',name:'Café',priceCents:3000}]}}));
  }
  return { code: 200, body: { version: 0, chargeMode: 'live', agent: { ai: false }, items: [{ id: 'cafe', name: 'Café', priceCents: 3000 }] } };
};
const view=await cashierPage(options);
await view.run('editCatalog()');
hold = true;
const stale = view.run('editCatalog()');
await new Promise(setImmediate);
view.$('filasCatalogo').children[0].children[1].value = '35';
view.$('filasCatalogo').oninput();
await view.run('saveCatalog()');
assert(view.run('catalogVersion') === 1 && view.run('catalog[0].priceCents') === 3500 && view.$('filasCatalogo').children[0].children[1].value === '35');
oldReply();
await stale;
assert(view.run('catalogVersion') === 1 && view.run('catalog[0].priceCents') === 3500 && view.$('filasCatalogo').children[0].children[1].value === '35');

});

test('a QR retry completed while another paid order is selected must load again when returning',async()=>{
 const first=orderFixture(1),id=first.id;
 let release;
 const view=await cashierPage({orders:[first,orderFixture(2,{status:'paid',qr_image:null})],send:async url=>{
  if(url===`/api/orders/${id}`)return new Promise(resolve=>release=()=>resolve({code:200,body:first}));
 }});
 await view.run(`openOrder(${id})`);
 view.$('qr').onerror();
 let writes=0;
 Object.defineProperty(view.$('qr'),'src',{set(){writes++;},get(){return view.$('qr').dataset.s;}});
 const retry=view.$('reloadQr').onclick();await new Promise(setImmediate);
 await view.run('openOrder(2)');release();await retry;
 await view.run(`openOrder(${id})`);
 assert.ok(writes>0 || !view.$('reloadQr').disabled,'must start a real image load or leave recovery enabled');
});


test('old successful action cannot clear newer bank uncertainty', async () => {
  const first = orderFixture(1);
  const old = [first];
  const failed = { ok: false, order: { ...first, checking: true, qr_image: null } };
  const recovered = { ok: true, order: first };

  const options = {
    orders: old,
    send: async (url) => {
      if (url === `/api/orders/${first.id}/reconcile`) return new Promise(resolve => releaseAction = () => resolve({ code: 200, body: recovered }));
      if (url === '/api/orders' && hold) return new Promise(resolve => releaseRefresh = () => resolve({ code: 200, body: [failed.order] }));
    }
  };

  let releaseAction, releaseRefresh, hold = false;
  const view = await cashierPage(options);
  await view.run(`openOrder(${first.id})`);
  const action = view.$('conciliar').onclick();
  await new Promise(setImmediate);
  options.orders = [failed.order];
  await view.refresh();
  hold = true;
  releaseAction();
  await new Promise(setImmediate);

  try {
    assert.equal(view.run(`findOrder(${first.id}).checking`), true, 'the action already reported bank uncertainty');
    assert.equal(view.$('qr').hidden, true);
  } finally {
    releaseRefresh();
    await action;
  }

  hold = false;
  options.orders = [recovered.order];
  options.send = async (url) => {
    if (url === `/api/orders/${first.id}/reconcile`) return { code: 200, body: recovered };
  };

  await view.$('conciliar').onclick();
  assert.equal(view.$('qr').hidden, false);
  assert.equal(view.$('porCaja').hidden, false);
  assert.equal(view.$('sello').hidden, true);
});

test('leaving while an image load is active restarts it on return', async () => {
  const first = orderFixture(1);
  const view = await cashierPage({
    orders: [first, orderFixture(2, { status: 'paid', qr_image: null })],
    send: async url => {
      if (url === '/api/orders/1') return { code: 200, body: first };
    }
  });
  await view.run('openOrder(1)');
  let writes = 0;
  Object.defineProperty(view.$('qr'), 'src', {
    set() {
      writes++;
    },
    get() {
      return view.$('qr').dataset.s;
    }
  });
  view.$('qr').onerror();
  await view.$('reloadQr').onclick();
  assert.equal(writes, 1);
  await view.run('openOrder(2)');
  view.$('qr').onload();
  await view.run('openOrder(1)');
  assert.equal(writes, 2);
  view.$('qr').onload();
  assert.equal(view.$('qr').hidden, false);
});

test('photo button unlocks only after both save and photo finish', async () => {
for (const photoFirst of [true, false]) {
let releaseSave;
const view=await cashierPage({send:async (url,init)=>{if(url==='/api/catalog'&&init.method==='PUT')return new Promise(resolve=>{releaseSave=()=>resolve({code:200,body:{}});});}});
await view.run('editCatalog()');
view.run('globalThis.createImageBitmap = () => new Promise((resolve,reject) => globalThis.finishPhoto = () => reject(new Error("invalid photo")))');
view.$('foto').files=[{}];
const photo=view.$('foto').onchange();
await new Promise(setImmediate);
assert.equal(view.$('fotoBtn').disabled,true);
const saving=view.run('saveCatalog()');
await new Promise(setImmediate);
if(photoFirst){view.run('finishPhoto()');await photo;assert.equal(view.$('fotoBtn').disabled,true);releaseSave();await saving;}
else {releaseSave();await saving;assert.equal(view.$('fotoBtn').disabled,true);view.run('finishPhoto()');await photo;}
assert.equal(view.$('fotoBtn').disabled,false);
}
});

test('reopening a historic charge fetches its newer confirmed state', async () => {
  let historic = orderFixture(99, { invalid: true, ver: 1 });
  let calls = 0;
  const view = await cashierPage({
    send: async (url) => {
      if (url === '/api/orders/99') {
        calls++;
        return { code: 200, body: historic };
      }
    }
  });
  await view.run('openOrder(99)');
  assert.match(view.$('estado').textContent, /importe|monto/i);
  historic = orderFixture(99, { status: 'paid', invalid: true, ver: 2 });
  await view.run('openOrder(99)');
  assert.equal(calls, 2);
  assert.equal(view.$('sello').hidden, false);
  assert.match(view.$('estado').textContent, /confirmado/i);
});

test('QR retry resumes after an uncertain polling response', async () => {
  const order = orderFixture(1, { qr_image: 'AAAA' });
  const options = { orders: [order], send: async url => { if (url === '/api/orders/1') return { code: 200, body: order }; } };
  const view = await cashierPage(options);
  await view.run('openOrder(1)');
  let writes = 0;

  Object.defineProperty(view.$('qr'), 'src', { set() { writes++; }, get() { return view.$('qr').dataset.s; } });
  view.$('qr').onerror();
  await view.$('reloadQr').onclick();
  assert.equal(writes, 1);

  options.orders = [{ ...order, checking: true, qr_image: null }];
  await view.refresh();
  assert.equal(view.$('qr').hidden, true);

  view.$('qr').onload();
  options.orders = [order];
  await view.refresh();
  assert.equal(writes, 2);
  assert.equal(view.$('qr').hidden, true);

  view.$('qr').onload();
  assert.equal(view.$('qr').hidden, false);
  assert.equal(view.$('reloadQr').hidden, true);

  assert.equal(view.requests.filter(r => r.method === 'POST').length, 0);
});

test('the payments button counts what needs review and never opens the sheet by itself', async () => {
  const quiet = await cashierPage({ orders: [orderFixture(1, { status: 'paid' })] });
  assert.equal(quiet.$('payCount').textContent, ''); // nothing to review: no counter
  assert.equal(quiet.$('t-payments').getAttribute?.('aria-label') ?? quiet.$('t-payments')['aria-label'], 'Pagos');
  const view = await cashierPage({ orders: [orderFixture(1, { status: 'paid' }), orderFixture(2, { invalid: true }), orderFixture(3, { status: 'paid', duplicate: true })] });
  assert.equal(view.$('payCount').textContent, ' · 2');
  assert.equal(view.$('t-payments')['aria-label'], 'Pagos, 2 por revisar');
  assert.notEqual(view.$('paymentsSheet').open, true); // an incident is announced by the counter, the sheet is opened by the person
  assert.match(view.$('payLive').textContent, /2 pagos por revisar/);
});

// T5 (AU-15): registering cash or a transfer asks with its own sheet, not the native confirm(); only «Registrar» sends the request.
test('manual registration asks in its own sheet: cancelling sends nothing, confirming sends one request', async () => {
  const view = await cashierPage({ orders: [orderFixture(10)], send: (url) => (url.endsWith('/orders/10/manual') ? { code: 200, body: { recorded: true, method: 'cash' } } : null) });
  await view.refresh();
  await view.$('waiting-charges').children[0].onclick();
  const dialog = view.$('askDialog');
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = (value) => { dialog.returnValue = value; dialog.open = false; dialog.onclose(); };
  const manual = () => view.requests.filter((r) => r.method === 'POST' && r.url.endsWith('/manual'));

  const cancelled = view.$('cajaEfectivo').onclick();
  assert.equal(dialog.open, true);
  assert.match(view.$('askText').textContent, /¿Registrar \$30\.00 en .*\? El QR deja de valer\./);
  view.$('askNo').onclick(); await cancelled;
  assert.equal(manual().length, 0);

  const confirmed = view.$('cajaEfectivo').onclick();
  view.$('askYes').onclick(); await confirmed;
  assert.equal(manual().length, 1);
  assert.deepEqual(manual()[0].body, { method: 'cash' });
});

// T5 review: the sheet does not freeze the page, so the charge can change while it is open: «Registrar» then sends nothing.
for (const [name, change] of [['paid', (orders) => { orders[0] = orderFixture(10, { status: 'paid' }); }], ['gone', (orders) => { orders.length = 0; }]]) {
  test(`manual registration sends nothing if the charge is ${name} while the sheet is open`, async () => {
    const orders = [orderFixture(10)];
    const view = await cashierPage({ orders, send: (url) => (url.endsWith('/orders/10/manual') ? { code: 200, body: { recorded: true, method: 'cash' } } : null) });
    await view.refresh();
    await view.$('waiting-charges').children[0].onclick();
    const dialog = view.$('askDialog');
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = (value) => { dialog.returnValue = value; dialog.open = false; dialog.onclose(); };
    const pending = view.$('cajaEfectivo').onclick();
    change(orders); await view.refresh();
    view.$('askYes').onclick(); await pending;
    assert.equal(view.requests.filter((r) => r.method === 'POST' && r.url.endsWith('/manual')).length, 0);
  });
}
