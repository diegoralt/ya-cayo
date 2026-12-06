// Server-side catalog: the only source of prices. The cashier edits quantities, never prices.
// `pattern` feeds the rules-based capture (a regex source over lowercase text without accents).
export const CATALOG = [
  { id: 'cafe', name: 'Café', plural: 'Cafés', priceCents: 3000, pattern: '\\bcafes?\\b|americanos?' },
  { id: 'capu', name: 'Capuchino', plural: 'Capuchinos', priceCents: 4000, pattern: 'capuchinos?' },
  { id: 'pan', name: 'Pan dulce', plural: 'Panes dulces', priceCents: 1500, pattern: '\\bpan(es)?\\b|conchas?' },
  { id: 'jugo', name: 'Jugo', plural: 'Jugos', priceCents: 2500, pattern: 'jugos?' },
];

export const CAP_CENTS = 5000; // demo: max $50 actually charged
export const MAX_LINES = 10, MAX_QTY = 20;

// Unknown or missing value = 'test' ($0.01): the misconfiguration that moves the least money.
export const chargeModeOf = (v) => (v === 'live' ? 'live' : 'test');

// The only source of a catalog ticket's amount: lines [{id, qty}] -> { concept, listCents, chargeCents } or { error }.
// In 'test' the list total is illustrative and $0.01 is charged; the cap applies to what is charged (never truncated).
export function buildTicket(lines, { chargeMode = 'test' } = {}) {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > MAX_LINES) return { error: `el ticket lleva de 1 a ${MAX_LINES} productos` };
  const seen = new Set(), parts = [];
  let listCents = 0;
  for (const l of lines) {
    const it = CATALOG.find((c) => c.id === l?.id);
    if (!it || seen.has(it.id)) return { error: 'producto desconocido o repetido' };
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY) return { error: `cantidad entre 1 y ${MAX_QTY}` };
    seen.add(it.id);
    listCents += it.priceCents * l.qty;
    parts.push(`${l.qty} ${l.qty > 1 ? it.plural : it.name}`);
  }
  const concept = parts.join(', ').toLowerCase().replace(/^./, (x) => x.toUpperCase()).slice(0, 100);
  const chargeCents = chargeMode === 'live' ? listCents : 1;
  if (chargeCents > CAP_CENTS) return { error: 'tope de la demo: $50' };
  return { concept, listCents, chargeCents };
}

const NUM = Object.fromEntries(['un uno una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte']
  .flatMap((ws, i) => ws.split(' ').map((w) => [w, i + 1])));
// Words a fragment may carry besides products and quantities; anything else left over is an unknown product.
const FILLER = new Set('de del con o pieza piezas vaso vasos taza tazas orden ordenes dulce dulces otro otra otros otras mas por favor el la los las unos unas tambien'.split(' '));
const MAX_TEXT = 300;
export const MAX_DOUBTS = 3, MAX_DOUBT_LEN = 120;
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Rules-based capture: free text -> { lines:[{id, qty}], incomplete, doubts }. Conservative: a fragment without a
// catalog product, an out-of-range quantity or an empty text marks `incomplete` with a doubt; it never drops silently.
export function proposeByRules(text) {
  const qty = {}, doubts = [];
  const doubt = (d) => doubts.push(d.slice(0, MAX_DOUBT_LEN));
  const frags = fold(String(text ?? '')).split(/\s*(?:,|\+|\by\b|\be\b)\s*/).map((f) => f.trim()).filter(Boolean);
  for (const f of frags) {
    // Every product match in the fragment, in text order; each one takes the first number between the previous
    // match and itself ("tres piezas de pan" -> 3, "dos cafés un pan" -> 2 + 1); none = 1.
    const hits = CATALOG.flatMap((it) => [...f.matchAll(new RegExp(it.pattern, 'g'))].map((m) => ({ it, start: m.index, end: m.index + m[0].length }))).sort((x, y) => x.start - y.start);
    const hit = hits.length > 0;
    let from = 0, prev = null;
    for (const { it, start, end } of hits) {
      const gap = f.slice(from, start);
      // «café americano», «pan de concha»: an alias right after the same product names the same unit, not another one.
      const alias = prev === it.id && /^\s*(de\s+)?$/.test(gap);
      prev = it.id; from = end;
      if (alias) continue;
      const nums = gap.split(/\s+/).map((w) => (/^\d+$/.test(w) ? +w : NUM[w])).filter((x) => x !== undefined);
      const n = nums[0] ?? 1;
      if (nums.length > 1) doubt(`cantidad ambigua de ${it.name}: confirma cuántos`); // «dos o tres cafés»
      qty[it.id] = (qty[it.id] ?? 0) + n; // "un café y otro café" adds up instead of repeating the id
    }
    if (!hit) doubt(`no reconocí: «${f.slice(0, 60)}»`);
    else { // «un café con una pizza»: the café is found, but the pizza must not vanish
      let rest = f;
      for (const { start, end } of hits) rest = rest.slice(0, start) + ' '.repeat(end - start) + rest.slice(end);
      const extra = rest.split(/[^a-z0-9]+/).filter((w) => w && !/^[0-9]+$/.test(w) && NUM[w] === undefined && !FILLER.has(w));
      if (extra.length) doubt(`no reconocí: «${extra.join(' ').slice(0, 60)}»`);
    }
  }
  const lines = [];
  for (const it of CATALOG) {
    const q = qty[it.id];
    if (q === undefined) continue;
    if (q < 1 || q > MAX_QTY) { doubt(`cantidad de ${it.name} fuera de 1 a ${MAX_QTY}: revísala`); continue; }
    lines.push({ id: it.id, qty: q });
  }
  if (!frags.length) doubt('no escribiste qué cobrar');
  return { lines, incomplete: doubts.length > 0 || !lines.length, doubts: doubts.slice(0, MAX_DOUBTS) };
}

// The single response shape of POST /api/agent (rules now, AI in H3). Over the cap in 'live' is a doubt, not an error.
export function shapeProposal({ lines, incomplete, doubts }, { chargeMode = 'test', source = 'rules', notice = 'por reglas, sin IA' } = {}) {
  const priced = lines.map(({ id, qty }) => { const it = CATALOG.find((c) => c.id === id); return { id, qty, name: it.name, unitCents: it.priceCents }; });
  const listCents = priced.reduce((a, l) => a + l.qty * l.unitCents, 0);
  const chargeCents = !priced.length ? 0 : chargeMode === 'live' ? listCents : 1;
  doubts = [...doubts];
  if (chargeCents > CAP_CENTS) { incomplete = true; doubts.unshift('pasa del tope de la demo ($50): quita productos'); }
  return { lines: priced, listCents, chargeCents, incomplete, doubts: doubts.slice(0, MAX_DOUBTS), source, notice };
}

export const textTooLong = (t) => typeof t !== 'string' || t.length > MAX_TEXT;
