"""WooCommerce store channel (plan H3): the store's SERVER creates and queries charges; the browser never does.

Auth: Standard Webhooks signature (reconciliation.verify) with the store's own secret (/yacayo/store-secret, never
pey's webhook secret), over a JSON body whose `op` is signed too, so a body never replays across operations.
Binding: STORE#<store>:<order> / _ = {attempt, amount_cents, currency, order_key}; the charge is found through
ATTEMPT#<attempt>. order_key is WooCommerce's random per-order key: order ids restart when the store is reinstalled,
so a binding (or a payment) of another order with the same id never answers for this one.
The amount is the store's exact total (charge_mode does not apply here), so a test $0.01 payment on a real order is
classified invalid and never marks it paid. One store per instance (single holder); not a multi-merchant platform."""
import re
import uuid

from catalog import CAP_CENTS, load_catalog
import core
from core import CREATING_TIMEOUT_S, MAX_LIVE, RETRIES, Conflict, create_order, now_sec, order_by, order_sk, order_view, reconcile
from reconciliation import reconcile_on_read, verify

STORE = "wc"  # ponytail: one store per deployment (§3.8 of pey's terms: each merchant with its own key and instance)
ORDER = re.compile(r"[0-9]{1,20}", re.ASCII)
ORDER_KEY = re.compile(r"[A-Za-z0-9_]{8,64}", re.ASCII)
PAID = ("paid", "delivered")


def _key(order):
    return f"STORE#{STORE}:{order}"


def _cents(v):
    return v if isinstance(v, int) and not isinstance(v, bool) and 1 <= v <= CAP_CENTS else None


REVIEW = ("invalid", "late", "duplicate", "extra")  # classifications that need a person: never a reason to charge again


def _out(bind, v, total):
    """What the plugin compares before marking: store, order, amount and currency must all match its own order."""
    valid = [t["transaction_id"] for t in v["transactions"] if t["classification"] == "valid"]
    same = v["amount_cents"] == int(bind["amount_cents"]) == total
    status = "paid" if v["status"] in PAID and same and valid else "expired" if v["expired"] else "pending"
    review = any(t["classification"] in REVIEW for t in v["transactions"])  # a fact apart from `status`
    return {"store": STORE, "order": bind["order"], "orderKey": bind["order_key"], "amountCents": v["amount_cents"],
            "currency": bind["currency"],
            "status": status, "transactionId": valid[0] if status == "paid" else None,
            "payPath": f"/pay/{v['token']}", "expiresAt": v["expires_at"], "review": review}


def _current(db, pey, bind, now):
    """The bound charge, reconciled with pey first if it expired unpaid (a payment made in time must not be lost by
    rotating to a new QR). Returns (order or None, ok); ok=False if that query failed."""
    o = order_by(db, f"ATTEMPT#{bind['attempt']}") if bind else None
    if o and o.get("qr_id") and o["status"] == "pending" and now > o["expires_at"]:
        if not reconcile(db, pey, o["id"])["ok"]:
            return o, False
        o = order_by(db, f"ATTEMPT#{bind['attempt']}")
    return o, True


def create(db, pey, order, key, total, ttl=360, now=None, max_live=MAX_LIVE):
    """Returns (http code, body). Same total and live (or still being created) charge -> same intent. Expired unpaid ->
    a new intent. Different total while the bound one is live, or already paid -> 409 (one live charge per order).
    A binding of another order (other key, same id) is treated as foreign: 409 while live, replaced once it is not."""
    now = now or now_sec()
    for _ in range(RETRIES):
        bind = db.get(_key(order))
        mine = bool(bind) and bind.get("order_key") == key
        o, ok = _current(db, pey, bind, now)
        if not ok:
            return 503, {"error": "no se pudo consultar pey; reintenta"}
        if o and mine and o["status"] not in PAID and now > o["expires_at"] \
                and any(t["classification"] in REVIEW for t in order_view(db, o["id"], now)["transactions"]):
            # renewing would show the payer a fresh QR while a payment of theirs awaits a person: they could pay twice
            return 409, {"error": "hay un pago por revisar en este pedido; contacta a la tienda", "review": True}
        if o and o["status"] in PAID and mine:
            if int(bind["amount_cents"]) != total:
                return 409, {"error": "el pedido ya se pagó con otro total"}
            return 200, _out(bind, order_view(db, o["id"], now), total)
        live = o and now <= o["expires_at"] + (0 if o.get("qr_id") else CREATING_TIMEOUT_S)  # a stuck creation ends too
        # A binding without its order yet is a creation in flight (its request may still call create_order): it counts
        # as live until no Lambda can still be running it (timeout < 30 s, locked in infra/tests/test_stack.py).
        live = live or (bind and not o and now <= int(bind["since"]) + CREATING_TIMEOUT_S)
        # Every write is a compare-and-swap on (attempt, since): a request that read an older binding never overwrites
        # one that another request just claimed or renewed.
        cond = "attempt = :prev AND since = :ps" if bind else "attribute_not_exists(pk)"
        vals = {"prev": bind["attempt"], "ps": bind["since"]} if bind else {}
        if mine and (live or not o) and int(bind["amount_cents"]) == total:
            attempt = bind["attempt"]  # reuse: create_order is idempotent per attempt (lost response, double click)
            # Without its order (a failed or in-flight creation) this request may call create_order now: renew the
            # claim so another total cannot rebind the order while it runs.
            if not o and not db.update(_key(order), "SET since = :s", cond, s=now, **vals):
                continue
        elif live:
            return 409, {"error": "hay un cobro vivo con otro total; espera a que venza"}
        else:
            attempt = f"wc-{uuid.uuid4().hex}"
            rebind = db.t_update(_key(order), "SET attempt = :a, amount_cents = :c, currency = :m, #order = :o, since = :s, "
                                 "order_key = :k", cond, a=attempt, c=total, m="MXN", o=order, s=now, k=key, **vals)
            # The old charge must be as read: a payment confirmed meanwhile (status, sweep, webhook) bumps its ver, and
            # rebinding then would leave that payment on an order the binding no longer points to.
            same = [db.t_check("ORDER", "ver = :v", sk=order_sk(o["id"]), v=o["ver"])] if o else []
            if not db.tx(rebind, *same):
                continue  # another request rebound it or the old charge changed: re-evaluate
        r = create_order(db, pey, f"Pedido #{order}", total, ttl, now, attempt, max_live)
        if r.get("full"):
            return 409, {"error": f"máximo {max_live} cobros vivos; intenta en un momento"}
        if r.get("creating"):
            return 409, {"error": "el cobro se está creando; reintenta en unos segundos"}
        return 201, _out({"order": order, "order_key": key, "amount_cents": total, "currency": "MXN"},
                         order_view(db, r["id"], now), total)
    raise Conflict("store.create")


def status(db, pey, order, key, total, now=None):
    """Read-only plus the same capped, leased reconciliation as the payer page: never creates a charge."""
    bind = db.get(_key(order))
    o = order_by(db, f"ATTEMPT#{bind['attempt']}") if bind and bind.get("order_key") == key else None
    if not o or not o.get("qr_id"):
        return 404, {"error": "sin cobro para ese pedido"}

    done = reconcile_on_read(db, pey, [o], now)
    result = _out(bind, order_view(db, o["id"], now, o=None if done else o), total)

    if result['status'] != 'paid' and result['review'] is False and db.get(f"PENDREC#{o['id']}"):
        return 503, {'error': 'No pudimos consultar el pago. Si ya pagaste, no vuelvas a pagar.'}

    return 200, result

def handle(db, pey, secret, raw, headers, now=None):
    """POST /api/store. Returns (http code, body)."""
    if not secret:
        return 404, None
    b = verify(secret, raw, headers, now)
    if not isinstance(b, dict):
        return 401, {"error": "firma inválida"}
    if b.get("op") == "catalog" and b.get("store") == STORE:  # read-only: the cashier's products, one way (cashier -> store)
        version, items = load_catalog(db)
        return 200, {"version": version, "items": [{"id": i["id"], "name": i["name"], "priceCents": i["priceCents"]} for i in items]}
    order, key, total = b.get("order"), b.get("orderKey"), _cents(b.get("totalCents"))
    if b.get("store") != STORE or not isinstance(order, str) or not ORDER.fullmatch(order) or total is None \
            or not isinstance(key, str) or not ORDER_KEY.fullmatch(key) or b.get("currency") != "MXN":
        return 400, {"error": f"store, order, orderKey, totalCents (1..{CAP_CENTS}) y currency MXN"}
    if b.get("op") == "create":
        return create(db, pey, order, key, total, now=now)
    if b.get("op") == "status":
        return status(db, pey, order, key, total, now)
    return 400, {"error": "op: create, status o catalog"}


def listed(db, limit=10):
    """The store's latest charges for the cashier's read-only «Tienda en línea»: no QR, token or transactions, and never
    part of the counter's list, day cut or report."""
    out = []
    for o in core.recent_orders(db, 20, consistent=False):  # the counter's window: one cheap eventual read
        if o.get("qr_id") and o["attempt"].startswith("wc-") and len(out) < limit:
            v = order_view(db, o["id"], now_sec(), o=o)
            out.append({"id": v["id"], "concept": v["concept"], "amount_cents": v["amount_cents"], "status": v["status"],
                        "expired": v["expired"], "expires_at": v["expires_at"],
                        "review": any(t["classification"] in REVIEW for t in v["transactions"])})
    return out
