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
