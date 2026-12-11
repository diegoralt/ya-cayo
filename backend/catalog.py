"""Server-side catalog and rules-based capture (port of src/catalog.js; the AI capture is in agent.py).
The only source of prices: the ticket carries ids and quantities; prices change only through PUT /api/catalog.
The merchant's catalog is one item (CATALOG / _); without it, the CATALOG seed (version 0).
backend/tests/test_catalog.py compares the seed behaviour with the frozen JS original."""
import re
import unicodedata
import uuid

CATALOG = [
    {"id": "cafe", "name": "Café", "plural": "Cafés", "priceCents": 3000, "pattern": "\\bcafes?\\b|americanos?"},
    {"id": "capu", "name": "Capuchino", "plural": "Capuchinos", "priceCents": 4000, "pattern": "capuchinos?"},
    {"id": "pan", "name": "Pan dulce", "plural": "Panes dulces", "priceCents": 1500, "pattern": "\\bpan(es)?\\b|conchas?"},
    {"id": "jugo", "name": "Jugo", "plural": "Jugos", "priceCents": 2500, "pattern": "jugos?"},
]
SEED = {c["id"]: c for c in CATALOG}
MAX_PRODUCTS, MAX_NAME, MAX_PRICE_CENTS = 30, 30, 100_000  # keeps the item under 4 KB (1 RCU) and bounds the AI prompt
NAME = re.compile(r"[0-9A-Za-zÀ-ÿ .()/'%-]+")  # Latin only (≤2 bytes per character) and no separators of SPLIT
CAP_CENTS = 5000  # demo: max $50 actually charged
MAX_LINES, MAX_QTY = 10, 20
MAX_TEXT = 300
MAX_DOUBTS, MAX_DOUBT_LEN = 3, 120
NUM = {w: i + 1 for i, ws in enumerate(["un uno una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
                                        "once", "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho",
                                        "diecinueve", "veinte"]) for w in ws.split()}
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
    try:
        return int(v) if float(v).is_integer() else None
    except OverflowError:  # an integer too big for a float: not a quantity
        return None


def _full(i, name, price_cents):
    """A stored product -> what the rules need. A seed product keeps its plural and pattern while its name does."""
    seed = SEED.get(i)
    if seed and seed["name"] == name:
        return {**seed, "priceCents": price_cents}
    words = [r"[y&]" if w == "y" else re.escape(w) + r"(?:es|s)?" for w in _fold(name).split()]
    return {"id": i, "name": name, "plural": name, "priceCents": price_cents,
            "pattern": r"(?<![a-z0-9])" + r"\s+".join(words) + r"(?![a-z0-9])"}


def load_catalog(db):
    """(version, items)."""
    it = db.get("CATALOG")
    if not it:
        return 0, CATALOG
    return int(it["version"]), [_full(p["id"], p["name"], int(p["priceCents"])) for p in it["items"]]


def clean_catalog(items, current):
    """Items sent by the editor -> (rows to store, None) or (None, error). Known ids are kept; the rest are new."""
    if not isinstance(items, list) or not 1 <= len(items) <= MAX_PRODUCTS:
        return None, f"el catálogo lleva de 1 a {MAX_PRODUCTS} productos"
    known, ids, names, rows = {c["id"] for c in current}, set(), set(), []
    for it in items:
        name = it.get("name") if isinstance(it, dict) else None
        name = " ".join(name.split()) if isinstance(name, str) else ""
        if not 1 <= len(name) <= MAX_NAME or not NAME.fullmatch(name) or not re.search("[a-z0-9]", _fold(name)):
            return None, f"nombre de 1 a {MAX_NAME} letras o números, sin comas ni «+»"
        price = _qty(it.get("priceCents"))
        if price is None or not 1 <= price <= MAX_PRICE_CENTS:
            return None, f"precio de «{name}» entre $0.01 y $1000"
        if _fold(name) in names:
            return None, f"«{name}» está repetido"
        i = it.get("id")
        if not isinstance(i, str) or i not in known or i in ids:
            i = "p" + uuid.uuid4().hex[:6]
        ids.add(i)
        names.add(_fold(name))
        rows.append({"id": i, "name": name, "priceCents": price})
    return rows, None


def save_catalog(db, version, rows):
    """Conditional on the version the editor loaded. False if someone saved in between."""
    cond = "attribute_not_exists(pk)" if version == 0 else "#version = :v"
    vals = {} if version == 0 else {"v": version}
    return db.update("CATALOG", "SET #version = :n, #items = :i", cond, n=version + 1, i=rows, **vals) is not None


def build_ticket(lines, charge_mode="test", catalog=CATALOG):
    """lines [{id, qty}] -> {concept, listCents, chargeCents} or {error}. The cap applies to what is charged."""
    if not isinstance(lines, list) or not 1 <= len(lines) <= MAX_LINES:
        return {"error": f"el ticket lleva de 1 a {MAX_LINES} productos"}
    by_id = {c["id"]: c for c in catalog}
    seen, parts, list_cents = set(), [], 0
    for line in lines:
        it = by_id.get(line.get("id")) if isinstance(line, dict) and isinstance(line.get("id"), str) else None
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
        return {"error": "el máximo por cobro es $50"}
    return {"concept": concept, "listCents": list_cents, "chargeCents": charge}


def _fold(s):
    s = re.sub(r"\s", " ", s.lower())
    return re.sub("[̀-ͯ]", "", unicodedata.normalize("NFD", s))


def propose_by_rules(text, catalog=CATALOG):
    """Free text -> {lines, incomplete, doubts}. Conservative: an unknown fragment, an out-of-range quantity or an
    empty text marks `incomplete` with a doubt; nothing is dropped silently."""
    qty, doubts = {}, []
    doubt = lambda d: doubts.append(d[:MAX_DOUBT_LEN])  # noqa: E731
    # JS regexes: \b and \d are ASCII there. _fold maps Unicode whitespace to ' ' first, then ASCII mode.
    patterns = [(c, re.compile(c["pattern"], re.ASCII)) for c in catalog]
    folded = _fold("" if text is None else str(text))
    for c, p in patterns:
        if "[y&]" in c["pattern"]:  # «jamón y queso» is one product: its «y» must not split the order
            folded = p.sub(lambda m: re.sub(r"\by\b", "&", m[0]), folded)
    frags = [f.strip() for f in SPLIT.split(folded) if f.strip()]
    for f in frags:
        # each product match takes the first number between the previous match and itself; none = 1
        # of overlapping matches only the longest counts («café frío» is not also a «café»)
        hits = []
        for c, start, end in sorted(((c, m.start(), m.end()) for c, p in patterns for m in p.finditer(f)), key=lambda h: h[1] - h[2]):
            if all(end <= s or start >= e for _, s, e in hits):
                hits.append((c, start, end))
        hits.sort(key=lambda h: h[1])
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
    for c in catalog:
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


def shape_proposal(p, charge_mode="test", source="rules", notice="por reglas, sin IA", catalog=CATALOG):
    """The single response shape of POST /api/agent. The CoDi cap is not checked here: the account may still be paid in cash
    or by transfer; build_ticket enforces it when the CoDi charge is created."""
    by_id = {c["id"]: c for c in catalog}
    priced = [{"id": line["id"], "qty": line["qty"], "name": by_id[line["id"]]["name"], "unitCents": by_id[line["id"]]["priceCents"]}
              for line in p["lines"]]
    list_cents = sum(x["qty"] * x["unitCents"] for x in priced)
    charge = 0 if not priced else list_cents if charge_mode == "live" else 1
    return {"lines": priced, "listCents": list_cents, "chargeCents": charge, "incomplete": p["incomplete"],
            "doubts": p["doubts"][:MAX_DOUBTS], "source": source, "notice": notice}


def text_too_long(t):
    return not isinstance(t, str) or len(t.encode("utf-16-le", "surrogatepass")) // 2 > MAX_TEXT  # JS length counts UTF-16 units
