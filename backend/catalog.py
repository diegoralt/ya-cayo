"""Server-side catalog and rules-based capture (port of src/catalog.js; the AI capture is in agent.py).
The only source of prices: the cashier edits quantities, never prices. backend/tests/test_catalog.py runs the JS
original through node and fails on any drift (catalog, tickets, proposals, text limit)."""
import re
import unicodedata

CATALOG = [
    {"id": "cafe", "name": "Café", "plural": "Cafés", "priceCents": 3000, "pattern": "\\bcafes?\\b|americanos?"},
    {"id": "capu", "name": "Capuchino", "plural": "Capuchinos", "priceCents": 4000, "pattern": "capuchinos?"},
    {"id": "pan", "name": "Pan dulce", "plural": "Panes dulces", "priceCents": 1500, "pattern": "\\bpan(es)?\\b|conchas?"},
    {"id": "jugo", "name": "Jugo", "plural": "Jugos", "priceCents": 2500, "pattern": "jugos?"},
]
BY_ID = {c["id"]: c for c in CATALOG}
CAP_CENTS = 5000  # demo: max $50 actually charged
MAX_LINES, MAX_QTY = 10, 20
MAX_TEXT = 300
MAX_DOUBTS, MAX_DOUBT_LEN = 3, 120
NUM = {w: i + 1 for i, ws in enumerate(["un uno una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
                                        "once", "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho",
                                        "diecinueve", "veinte"]) for w in ws.split()}
# JS regexes: \b and \d are ASCII there. Unicode whitespace is mapped to ' ' first (JS \s covers it), then ASCII mode.
PATTERNS = [(c, re.compile(c["pattern"], re.ASCII)) for c in CATALOG]
# Words a fragment may carry besides products and quantities; anything else left over is an unknown product.
FILLER = set("de del con o pieza piezas vaso vasos taza tazas orden ordenes dulce dulces otro otra otros otras mas por favor el la los las "
             "unos unas tambien".split())
SPLIT = re.compile(r"\s*(?:,|\+|\by\b|\be\b)\s*", re.ASCII)


def charge_mode_of(v):
    return "live" if v == "live" else "test"  # unknown or missing = 'test' ($0.01)


def _qty(v):
    """Number.isInteger after JSON.parse: 2 and 2.0 are integers, true and '2' are not."""
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return None
    return int(v) if float(v).is_integer() else None


def build_ticket(lines, charge_mode="test"):
    """lines [{id, qty}] -> {concept, listCents, chargeCents} or {error}. The cap applies to what is charged."""
    if not isinstance(lines, list) or not 1 <= len(lines) <= MAX_LINES:
        return {"error": f"el ticket lleva de 1 a {MAX_LINES} productos"}
    seen, parts, list_cents = set(), [], 0
    for line in lines:
        it = BY_ID.get(line.get("id")) if isinstance(line, dict) and isinstance(line.get("id"), str) else None
        if not it or it["id"] in seen:
            return {"error": "producto desconocido o repetido"}
        q = _qty(line.get("qty"))
        if q is None or not 1 <= q <= MAX_QTY:
            return {"error": f"cantidad entre 1 y {MAX_QTY}"}
        seen.add(it["id"])
        list_cents += it["priceCents"] * q
        parts.append(f"{q} {it['plural'] if q > 1 else it['name']}")
    concept = ", ".join(parts).lower()
    concept = (concept[:1].upper() + concept[1:])[:100]
    charge = list_cents if charge_mode == "live" else 1
    if charge > CAP_CENTS:
        return {"error": "tope de la demo: $50"}
    return {"concept": concept, "listCents": list_cents, "chargeCents": charge}


def _fold(s):
    s = re.sub(r"\s", " ", s.lower())
    return re.sub("[̀-ͯ]", "", unicodedata.normalize("NFD", s))


def propose_by_rules(text):
    """Free text -> {lines, incomplete, doubts}. Conservative: an unknown fragment, an out-of-range quantity or an
    empty text marks `incomplete` with a doubt; nothing is dropped silently."""
    qty, doubts = {}, []
    doubt = lambda d: doubts.append(d[:MAX_DOUBT_LEN])  # noqa: E731
    frags = [f.strip() for f in SPLIT.split(_fold("" if text is None else str(text))) if f.strip()]
    for f in frags:
        # each product match takes the first number between the previous match and itself; none = 1
        hits = sorted(((c, m.start(), m.end()) for c, p in PATTERNS for m in p.finditer(f)), key=lambda h: h[1])
        frm, prev = 0, None
        for c, start, end in hits:
            gap = f[frm:start]
            # «café americano», «pan de concha»: an alias right after the same product names the same unit
            alias = prev == c["id"] and re.fullmatch(r"\s*(de\s+)?", gap, re.ASCII)
            prev, frm = c["id"], end
            if alias:
                continue
            words = gap.split()
            nums = [int(w) if re.fullmatch(r"[0-9]+", w) else NUM[w] for w in words if re.fullmatch(r"[0-9]+", w) or w in NUM]
            n = nums[0] if nums else 1
            if len(nums) > 1:
                doubt(f"cantidad ambigua de {c['name']}: confirma cuántos")  # «dos o tres cafés»
            qty[c["id"]] = qty.get(c["id"], 0) + n  # "un café y otro café" adds up
        if not hits:
            doubt(f"no reconocí: «{f[:60]}»")
        else:  # «un café con una pizza»: the café is found, but the pizza must not vanish
            rest = f
            for _, start, end in hits:
                rest = rest[:start] + " " * (end - start) + rest[end:]
            extra = [w for w in re.split(r"[^a-z0-9]+", rest) if w and not re.fullmatch(r"[0-9]+", w) and w not in NUM and w not in FILLER]
            if extra:
                doubt(f"no reconocí: «{' '.join(extra)[:60]}»")
    lines = []
    for c in CATALOG:
        q = qty.get(c["id"])
        if q is None:
            continue
        if not 1 <= q <= MAX_QTY:
            doubt(f"cantidad de {c['name']} fuera de 1 a {MAX_QTY}: revísala")
            continue
        lines.append({"id": c["id"], "qty": q})
    if not frags:
        doubt("no escribiste qué cobrar")
    return {"lines": lines, "incomplete": bool(doubts) or not lines, "doubts": doubts[:MAX_DOUBTS]}


def shape_proposal(p, charge_mode="test", source="rules", notice="por reglas, sin IA"):
    """The single response shape of POST /api/agent. Over the cap in 'live' is a doubt, not an error."""
    priced = [{"id": line["id"], "qty": line["qty"], "name": BY_ID[line["id"]]["name"], "unitCents": BY_ID[line["id"]]["priceCents"]}
              for line in p["lines"]]
    list_cents = sum(x["qty"] * x["unitCents"] for x in priced)
    charge = 0 if not priced else list_cents if charge_mode == "live" else 1
    incomplete, doubts = p["incomplete"], list(p["doubts"])
    if charge > CAP_CENTS:
        incomplete = True
        doubts.insert(0, "pasa del tope de la demo ($50): quita productos")
    return {"lines": priced, "listCents": list_cents, "chargeCents": charge, "incomplete": incomplete,
            "doubts": doubts[:MAX_DOUBTS], "source": source, "notice": notice}


def text_too_long(t):
    return not isinstance(t, str) or len(t.encode("utf-16-le", "surrogatepass")) // 2 > MAX_TEXT  # JS length counts UTF-16 units
