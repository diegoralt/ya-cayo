// Pure voice logic (no DOM, no network): what the cashier said -> an intent, and the sentence that reads the total.
// Loaded by the cashier page as a static module and by `node --test`. The server never sees audio, only the text.
const fold = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
const NO = /\b(no|nel|cancela\w*|cancelar|espera|detente|alto|para|olvidalo)\b/;
const MAX_TEXT = 300; // same cap as the server's capture text
const METHODS = { codi: /\b(codi|cody|kodi|cobi|qr)\b/, cash: /\befectivo\b/, transfer: /\btransferencia\b/, card: /\b(tarjeta|debito|credito)\b/ };

// step: 'order' | 'method' | 'confirm'. Returns { kind, ... }; kinds: text | long | method | confirm | cancel | noise | unknown.
export function parseIntent(raw, step) {
  const t = fold(raw);
  if (t.length < 2) return { kind: 'noise' };
  if (NO.test(t) && step !== 'order') return { kind: 'cancel' }; // any «no» ends it: a doubtful phrase never confirms
  if (step === 'order') {
    if (/^(cancela\w*|olvidalo|nada|no)$/.test(t)) return { kind: 'cancel' };
    if (t.length < 3) return { kind: 'noise' };
    const text = String(raw).trim();
    // Never truncated: a cut could drop products and the server would see a complete-looking order (Codex, PR #19).
    return text.length > MAX_TEXT ? { kind: 'long' } : { kind: 'text', text };
  }
  if (step === 'method') {
    const found = Object.entries(METHODS).filter(([, words]) => words.test(t));
    if (found.length !== 1) return { kind: 'unknown' }; // none or more than one: ask again
    return { kind: 'method', method: found[0][0] }; // «card» is understood but not offered yet
  }
  if (step === 'confirm') {
    // Only a whole, bounded confirmation phrase («sí, cobra» / «confirmo»): «sí» alone, questions or doubtful phrases
    // that merely contain the word («quiero saber si confirmo», «¿sí cobra comisión?») never confirm.
    return /^(?:si )?confirm(?:o|ado|a)$|^si cobra(?:lo)?$/.test(t) ? { kind: 'confirm' } : { kind: 'unknown' };
  }
  return { kind: 'unknown' };
}

// «Son 75 pesos» / «Son 75 pesos con 50 centavos» / «Es 1 peso». The list total of the catalog, never the charged amount.
export function spokenTotal(cents) {
  const pesos = Math.floor(cents / 100), c = cents % 100;
  const p = pesos === 1 ? 'Es 1 peso' : `Son ${pesos} pesos`;
  return c ? (pesos === 0 ? `Son ${c} centavos` : `${p} con ${c} centavos`) : p;
}
