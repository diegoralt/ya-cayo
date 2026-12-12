// Pure voice logic (no DOM, no network): what the cashier said -> an intent, and the sentence that reads the total.
// Loaded by the cashier page as a static module and by `node --test`. The server never sees audio, only the text.
const fold = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
const NO = /\b(no|nel|cancela\w*|cancelar|espera|detente|alto|para|olvidalo)\b/;
const MAX_TEXT = 300; // same cap as the server's capture text
const METHODS = { codi: /\b(codi|cody|kodi|cobi|qr)\b/, cash: /\befectivo\b/, transfer: /\btransferencia\b/, card: /\b(tarjeta|debito|credito)\b/ };

// A phrase takes products out only if it starts with one of these; anywhere else the server marks it doubtful.
const REMOVE = /^(?:quita(?:r|le|me)?|elimina|borra|sin|menos|ya no (?:quiere|quiero))\b\s*/;
const UNCLEAR = /\b(no|sin|menos|quit\w*|sac\w*|elimin\w*|borr\w*)\b/;
const DONE = /^(?:ya )?(?:no|listo|nada mas|es todo|eso es todo|seria todo)(?: gracias| por favor)?$/;
const ADD_VERB = /^\s*(?:y\s+)?(?:agr[eé]ga|a[ñn][aá]de|ponle|p[oó]nme|dame)(?:me|r)?\s+/i; // the capture only knows products
const QUANTITY = /^(?:el|la|los|las|mi|mis|un|uno|una|unos|unas|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|medio|media|otro|otra|\d+)$/; // «un té», «el té» are products, «te pago» is not
const NOISE = /^(?:eh+|este|pues|bueno|ya|ok|gracias|porfa|mm+|si|quiero|quisiera|prefiero|mejor|seria|sera|voy|pagaria|pagare|cobra|cobrale|cobralo|cobrame|me|lo|le|es|que|sea|gustaria)$/;
// The words left of an order once the payment method is taken out: «codi y un pan» -> «un pan». The method words and the
// fillers touching them («y en», «con», «por favor») go; null when nothing but noise remains.
function orderBesideMethod(raw, method) {
  const w = String(raw).trim().split(/\s+/), f = w.map(fold), gone = f.map((x) => METHODS[method].test(x) || /\b(?:debito|credito)\b/.test(x));
  const FILL = /^(?:con|en|por|de|la|el|va|a|y|pago|paga|pagar|sera|favor|codigo)$/;
  // «con una transferencia», «por transferencia bancaria»: words that only dress the method itself.
  f.forEach((x, i) => { if ((x === 'una' && method === 'transfer' && gone[i + 1]) || (/^bancari[ao]$/.test(x) && gone[i - 1])) gone[i] = true; });
  // «te pago en efectivo», «va a ser en efectivo», «con CoDi está bien»: how one pays, not what is bought («un té en efectivo» stays).
  f.forEach((x, i) => {
    const lo = /^(?:lo|la|los|las)$/.test(f[i + 1] ?? '') ? 1 : 0; // «te lo pago»
    if (x === 'te' && !QUANTITY.test(f[i - 1] ?? '') && /^pag(?:o|are|a)$/.test(f[i + 1 + lo] ?? '')) { gone[i] = true; if (lo) gone[i + 1] = true; }
    if (x === 'ser' && f[i - 1] === 'a' && f[i - 2] === 'va') gone[i] = true;
    if (/^esta(?:ria)?$/.test(x) && f[i + 1] === 'bien') gone[i] = gone[i + 1] = true;
  });
  for (let moved = true; moved;) { moved = false; for (let i = 0; i < w.length; i++) if (!gone[i] && (FILL.test(f[i]) || NOISE.test(f[i])) && (gone[i - 1] || gone[i + 1])) { gone[i] = moved = true; } }
  const rest = w.filter((_, i) => !gone[i]).join(' ');
  return fold(rest).split(' ').every((x) => !x || NOISE.test(x) || FILL.test(x)) ? null : rest;
}
// A method with an order beside it keeps the order: the flow adds it and reads the new total before asking to confirm.
function withMethod(raw, method) {
  const text = orderBesideMethod(raw, method);
  if (text === null) return { kind: 'method', method };
  return text.length > MAX_TEXT ? { kind: 'long' } : { kind: 'method', method, text };
}
const asOrder = (raw) => { const text = String(raw).trim(); return text.length > MAX_TEXT ? { kind: 'long' } : { kind: 'text', text }; };

// «quita un café y agrega un pan» is two orders. Cut only before an explicit verb (never at a bare «y», «sin» or «menos»).
const CUT = /^(?:quit(?:a|ar|ale|ame)|elimina|borra|agrega(?:r|me)?|anade|ponle|ponme|dame)$/;
const LINK = /^(?:y|e|luego|despues|tambien)?$/;
const MAX_EDITS = 4; // one server call each
// The ordered parts of a dictated or typed change, or null if there are too many.
export function splitEdits(raw) {
  const parts = [[]];
  for (const w of String(raw ?? '').trim().split(/\s+/)) {
    if (CUT.test(fold(w)) && parts.at(-1).some((x) => !LINK.test(fold(x)))) parts.push([]);
    parts.at(-1).push(w);
  }
  for (const p of parts) while (p.length && LINK.test(fold(p.at(-1)))) p.pop();
  const out = parts.filter((p) => p.length).map((p) => p.join(' '));
  return out.length <= MAX_EDITS ? out : null;
}

// step: 'order' | 'method' | 'confirm' | 'next' | 'edit' | 'save'. Returns { kind, ... }; kinds: text | long | method | confirm | cancel |
// noise | unknown | done | mixed | remove | save. 'save' also returns text/long.
export function parseIntent(raw, step) {
  const t = fold(raw);
  if (step === 'edit') { // typed or dictated capture: does it add or take out?
    const rest = REMOVE.test(t) ? t.replace(REMOVE, '') : '';
    return rest && !UNCLEAR.test(rest) ? { kind: 'remove', text: rest } : { kind: 'add', text: String(raw ?? '').replace(ADD_VERB, '') };
  }
  if (t.length < 2) return { kind: 'noise' };
  if (step === 'save') { // only the phrase saves; another change may be dictated instead
    // Phones sometimes repeat the phrase or hear «el cambio»; anything else around it still does not save.
    if (/^(?:(?:si|ok|y) )?(?:guarda(?:r|me)? (?:(?:los|el) )?cambios?(?: por favor)?(?: |$))+$/.test(t)) return { kind: 'save' };
    if (/^(no|cancela\w*|olvidalo)\b/.test(t)) return { kind: 'cancel' };
    // A short phrase that sounds like the order to save is asked again, not read as another change.
    const nearly = t.split(' ').length <= 5 && /\b(guarda\w*|cambios)\b/.test(t);
    return nearly || /^(si|ok|dale|va|confirmo)$/.test(t) ? { kind: 'unknown' } : asOrder(raw);
  }
  if (step === 'next') { // «¿algo más o cómo paga?»
    if (/\b(cancela\w*|olvidalo)\b/.test(t)) return { kind: 'cancel' };
    if (DONE.test(t)) return { kind: 'done' };
    if (REMOVE.test(t)) return asOrder(raw);
    const parts = splitEdits(raw); // «agrega un pan y quita un café»: led by a verb, each part is applied on its own
    if (parts?.length > 1 && CUT.test(fold(parts[0].replace(/^y\s+/i, '').split(' ')[0]))) return asOrder(raw);
    if (UNCLEAR.test(t)) return { kind: 'mixed' };
    const found = Object.entries(METHODS).filter(([, words]) => words.test(t));
    // A method only when nothing else was said: «un pan y en efectivo» must not drop the bread.
    if (found.length !== 1) return found.length ? { kind: 'mixed' } : asOrder(raw);
    return withMethod(raw, found[0][0]);
    return asOrder(raw);
  }
  if (NO.test(t) && step !== 'order') return { kind: 'cancel' }; // any «no» ends it: a doubtful phrase never confirms
  if (step === 'order') {
    if (/^(cancela\w*|olvidalo|nada|no)$/.test(t)) return { kind: 'cancel' };
    if (t.length < 3) return { kind: 'noise' };
    // Never truncated: a cut could drop products and the server would see a complete-looking order (Codex, PR #19).
    return asOrder(raw);
  }
  if (step === 'method') {
    const found = Object.entries(METHODS).filter(([, words]) => words.test(t));
    if (found.length !== 1) return { kind: 'unknown' }; // none or more than one: ask again
    return withMethod(raw, found[0][0]); // «card» is understood but not offered yet
  }
  if (step === 'confirm') {
    // Only a whole, bounded phrase with an action verb («confirmo», «cobra», «cóbralo»; «sí» may lead it). Assent alone («sí», «ok», «dale»), questions or doubtful phrases
    // that merely contain the word («quiero saber si confirmo», «¿sí cobra comisión?») never confirm.
    return /^(?:si )?(?:confirm(?:o|ado|a)|cobra(?:r|lo|le)?)$/.test(t) ? { kind: 'confirm' } : { kind: 'unknown' };
  }
  return { kind: 'unknown' };
}

// «Son 75 pesos» / «Son 75 pesos con 50 centavos» / «Es 1 peso». The list total of the catalog, never the charged amount.
export function spokenTotal(cents) {
  const pesos = Math.floor(cents / 100), c = cents % 100;
  const p = pesos === 1 ? 'Es 1 peso' : `Son ${pesos} pesos`;
  return c ? (pesos === 0 ? `Son ${c} centavos` : `${p} con ${c} centavos`) : p;
}

// ---- catalog by voice: «sube el café a 28 agrega té a 20 quita el jugo». Rules only, no AI; all or nothing. ----------------
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VERB = /^(sube|baja|cambia|pon|agrega|anade|quita|borra|elimina)$/, DROP = /^(quita|borra|elimina)$/, ADD = /^(agrega|anade)$/;
const words = (list) => Object.fromEntries(list.split(' ').map((w, i) => [w, i + 1]));
const SMALL = { ...words('uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve'), un: 1, una: 1 };
const TENS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const HUNDREDS = { ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
// 1..1000 in words, strictly: any leftover or repeated number is null.
function spoken(w) {
  const t = w.join(' ');
  if (t === 'mil') return 1000;
  if (t === 'cien') return 100;
  if (w[0] in HUNDREDS) { const rest = w.length > 1 ? spoken(w.slice(1)) : null; return w.length === 1 && w[0] !== 'ciento' ? HUNDREDS[w[0]] : rest > 0 && rest < 100 ? HUNDREDS[w[0]] + rest : null; }
  if (w.length === 1) return SMALL[w[0]] ?? TENS[w[0]] ?? null;
  if (w.length === 3 && w[0] in TENS && w[1] === 'y' && SMALL[w[2]] <= 9) return TENS[w[0]] + SMALL[w[2]];
  return null;
}
// «28», «$28.50», «treinta y cinco», «28 con 50 centavos», «28 pesos»; null when anything is left over.
function priceCents(tokens) {
  let w = tokens.filter((x, i) => !(x === 'pesos' && tokens.indexOf(x) === i)), extra = 0;
  const con = w.lastIndexOf('con');
  if (con > 0) {
    const tail = w.slice(con + 1);
    if (tail.at(-1) === 'centavos') tail.pop();
    extra = tail.length === 1 && /^\d{1,2}$/.test(tail[0]) ? Number(tail[0]) : spoken(tail);
    if (!(extra >= 1 && extra <= 99)) return null;
    w = w.slice(0, con);
  }
  const digits = w.length === 1 && /^\$?(\d+(?:\.\d{1,2})?)$/.exec(w[0]);
  const base = digits ? Number(digits[1]) : spoken(w);
  if (base == null || (extra && !Number.isInteger(base))) return null;
  const cents = Math.round(base * 100) + extra;
  return cents >= 1 && cents <= 100000 ? cents : null;
}
// Said around a product, not part of its name: «el jugo del inventario», «el precio del café».
const WHERE = / (?:del|de la|al|a la|en el|en la) (?:inventario|men[uú]|cat[aá]logo|lista)$/i, PRICE_OF = /^precio (?:del |de (?:la |los |las )?)/i;
// rows: [{name}] of the draft. Returns { changes: [{index, priceCents} | {index, remove} | {name, priceCents}] } or { error }.
export function parseCatalogCommand(raw, rows) {
  const tokens = String(raw ?? '').trim().split(/\s+/).map((x) => x.replace(/^[¿¡"«(]+|[.,;:!?"»)]+$/g, '')).filter(Boolean);
  const orders = [];
  for (const token of tokens) {
    if (VERB.test(plain(token))) orders.push([token]);
    else if (orders.length) orders.at(-1).push(token);
    else return { error: `No cambié nada. No entendí «${tokens.join(' ')}».` };
  }
  if (!orders.length) return { error: 'No cambié nada. Di, por ejemplo, «sube el café a 28».' };
  const live = rows.map((r, index) => ({ index, name: r.name })), changes = [];
  for (const [n, order] of orders.entries()) {
    if (n < orders.length - 1 && plain(order.at(-1)) === 'y') order.pop(); // «… a 28 y quita …»
    const said = `No cambié nada. No pude aplicar «${order.join(' ')}».`;
    const verb = plain(order[0]), rest = order.slice(1), a = rest.map(plain).lastIndexOf('a');
    const nameTokens = DROP.test(verb) ? rest : rest.slice(0, Math.max(a, 0));
    if (/^(el|la|los|las|un|una)$/.test(plain(nameTokens[0] ?? ''))) nameTokens.shift();
    let name = nameTokens.join(' ').replace(WHERE, '');
    if (!DROP.test(verb) && !ADD.test(verb)) name = name.replace(PRICE_OF, ''); // «quita el precio del jugo» must not drop the juice
    const key = plain(name);
    const found = live.filter((r) => { const k = plain(r.name.trim()); return key && (key === k || key === k + 's' || key === k + 'es'); });
    const price = DROP.test(verb) ? 0 : a < 0 ? null : priceCents(rest.slice(a + 1).map(plain));
    if (!name || name.length > 30 || price === null || (ADD.test(verb) ? found.length : found.length !== 1)) return { error: said };
    if (ADD.test(verb)) {
      const label = name[0].toUpperCase() + name.slice(1);
      live.push({ name: label, added: changes.length });
      changes.push({ name: label, priceCents: price });
      continue;
    }
    const row = found[0];
    if (row.index === undefined) return { error: said }; // changing what this same phrase just added: say it once
    if (DROP.test(verb)) { changes.push({ index: row.index, remove: true }); live.splice(live.indexOf(row), 1); }
    else changes.push({ index: row.index, priceCents: price });
  }
  return { changes };
}
// H6: «en productos…» said while selling edits a draft of the catalog (a copy: the saved list is never touched here).
export const CAT_PREFIX = /^\s*en (?:el )?(?:productos|cat[aá]logo)\b[\s,:]*/i;
export function catalogStep(items, text) {
  const result = parseCatalogCommand(text.replace(CAT_PREFIX, '').trim(), items);
  if (result.error) return { error: result.error };
  const draft = items.map((i) => ({ ...i }));
  for (const c of result.changes) { // indexes point at `items`: removals are marked and dropped at the end
    if (c.index === undefined) draft.push({ name: c.name, priceCents: c.priceCents });
    else if (c.remove) draft[c.index].gone = true;
    else draft[c.index].priceCents = c.priceCents;
  }
  return { draft: draft.filter((i) => !i.gone) };
}
// What saving `draft` would change in `saved`, as sentences to read aloud.
export function catalogLines(saved, draft) {
  const spoken = (c) => spokenTotal(c).replace(/^(Son|Es) /, ''), old = new Map(saved.map((i) => [i.id, i])), lines = [];
  for (const i of draft) {
    const o = old.get(i.id);
    if (!o) lines.push(`nuevo: ${i.name}, ${spoken(i.priceCents)}`);
    else {
      if (o.name !== i.name) lines.push(`${o.name} ahora se llama ${i.name}`); // a rename made elsewhere would be undone by saving this draft: say so
      if (o.priceCents !== i.priceCents) lines.push(`${i.name} de ${spoken(o.priceCents)} a ${spoken(i.priceCents)}`);
    }
  }
  for (const o of saved) if (!draft.some((i) => i.id === o.id)) lines.push(`se quita ${o.name}`);
  return lines;
}
