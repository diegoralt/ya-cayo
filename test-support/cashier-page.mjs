import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as voice from '../public/voice.js';

const html = readFileSync(new URL('../public/cashier.html', import.meta.url), 'utf8');
const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*$/m, '');
export const orderFixture = (id, changes = {}) => ({
  id, concept: 'Café ' + id, amount_cents: 3000, list_cents: 3000, status: 'pending',
  expires_at: Math.floor(Date.now() / 1000) + 300, attempt: 'sale-' + id, token: 'token-' + id,
  qr_image: 'AAAA', ver: 1, ...changes,
});
export async function cashierPage(options = {}) {
  const els = {}, requests = [], intervals = [], scrolls = [], storage = { token: 'fixture' };
  const el = () => ({
    children: [], dataset: new Proxy({}, { set(target, key, value) { target[key] = String(value); return true; } }), style: {}, hidden: false, disabled: false, _value: '', _text: '',
    get value() { return this._value; }, set value(value) { this._value = String(value ?? ''); },
    get textContent() { return this._text + this.children.map(child => child.textContent).join(' '); },
    set textContent(value) { this._text = String(value ?? ''); this.children = []; },
    set innerHTML(_) { this.children = []; this._text = ''; },
    append(...children) { for (const child of children) { child.parentNode = this; this.children.push(child); } },
    setAttribute(name, value) { this[name] = String(value); },
    addEventListener(name, handler) { this['on' + name] = handler; },
    get firstChild() { return this.children[0]; }, get lastChild() { return this.children.at(-1); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(child => child !== this); },
    scrollIntoView(value) { scrolls.push({ id: this.id, value }); }, focus() { if (!this.hidden) doc.activeElement = this; },
  });
  const $ = id => (els[id] ??= Object.assign(el(), { id }));
  for (const match of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) $(match[1]).hidden = /\bhidden\b/.test(match[0]);
  const fetch = async (url, init = {}) => {
    requests.push({ url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null });
    let response = await options.send?.(url, init);
    if (!response) {
      if (url === '/api/catalog') response = { code: 200, body: { version: options.catalogVersion ?? 0, chargeMode: 'live', agent: options.agent ?? { ai: false },
        items: options.catalog ?? [{ id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000 }] } };
      else if (url === '/api/orders') response = { code: 200, body: options.orders ?? [] };
      else if (url === '/api/store-orders') response = options.storeOrders ?? { code: 200, body: [] };
      else if (url === '/api/day') response = { code: 200, body: { codi: { cents: 0, listCents: 0, count: 0 },
        cash: { cents: 0, count: 0 }, transfer: { cents: 0, count: 0 }, top: [], exceptions: options.exceptions ?? [] } };
      else throw new Error('Unexpected fixture request: ' + url);
    }
    return { ok: response.code >= 200 && response.code < 300, status: response.code,
      json: async () => JSON.parse(JSON.stringify(response.body)) };
  };
  const doc = { getElementById: $, createElement: el, addEventListener() {}, body: { classList: { toggle() {} } }, activeElement: null };
  const ctx = vm.createContext({
    ...voice, fetch, crypto, Date, URLSearchParams, location: { search: '', origin: 'https://example.test' },
    navigator: options.navigator ?? {}, window: {}, AbortController, setTimeout, clearTimeout, confirm: () => true,
    setInterval(fn, ms) { intervals.push({ fn, ms }); },
    document: doc,
    sessionStorage: { getItem: key => storage[key] ?? null, setItem: (key, value) => { storage[key] = value; },
      removeItem: key => { delete storage[key]; } },
  });
  vm.runInContext(code, ctx);
  await new Promise(resolve => setTimeout(resolve, 20));
  return { $, requests, intervals, scrolls, run: source => vm.runInContext(source, ctx),
    refresh: () => vm.runInContext('refresh()', ctx) };
}
