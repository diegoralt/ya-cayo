"""HTTP API v2 router for the cashier/payer API (port of src/server.js over core.py).
Contracts: test/contracts/http.json. /api/agent: agent.py (rules without configuration or key). Pages: only /, /pay/<token> and /voice.js.
Cashier identity: only the `sub` of the JWT that API Gateway verified (requestContext.authorizer), looked up in
USER#<sub> -> MERCHANT#<id> (both without merchant prefix). Headers and bodies never choose a merchant.
Public routes name it: /webhook/<id> and /pay/<id>.<token>; without <id> they are the installation's own. Naming one only
picks whose secret verifies the signature or whose partition holds the token."""
import base64
import functools
import gzip
import json
import math
import os
import re
import sys
import time
import uuid
from decimal import Decimal
from pathlib import Path

from agent import PHOTO_MAX_BYTES, PHOTO_MAX_SIDE, Agent, config_from_env, jpeg_size
from catalog import CAP_CENTS, MAX_NAME, MAX_PRICE_CENTS, MAX_PRODUCTS, build_ticket, charge_mode_of, clean_catalog, load_catalog, save_catalog, text_too_long
from core import MAX_MERCHANTS, MERCHANT_ID, collect_by_hand, create_order, day_cut, deliver, get_order, get_record, metrics, now_sec, \
    order_by, order_view, qr_image, recent_orders, reconcile, record_sale
from reconciliation import BUDGET_S, handle_webhook, reconcile_marking, reconcile_on_read, sweep
import store

MAX_BODY = 64 * 1024
MAX_LIVE = 3
LISTED = 20  # orders the cashier shows
BY_HAND = ("cash", "transfer")
METRICS_TTL_S = 30  # /api/metrics reads both whole partitions; the cashier asks every 2 s
GRACE_S = 60  # the cashier also reconciles charges expired this recently; older ones in the window go to the sweep
SECURITY = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    "cache-control": "no-store",
    "strict-transport-security": "max-age=31536000",  # no includeSubDomains: the parent domain has other sites
    "permissions-policy": "geolocation=(), payment=(), usb=()",  # camera and microphone stay: menu photo and voice
    "content-security-policy": "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                               "img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
}
ATTEMPT = re.compile(r"[\w-]{8,64}", re.ASCII)
PAYMENT = re.compile(r"/api/payment/(?:([a-z0-9]{1,12})\.)?([\w-]{1,64})", re.ASCII)  # tokens are uuid4: 36 characters
WEBHOOK = re.compile(r"/webhook(?:/([a-z0-9]{1,12}))?", re.ASCII)
ORDER = re.compile(r"/api/orders/(\d{1,12})(?:/(deliver|reconcile|manual))?", re.ASCII)
PAY_PAGE = re.compile(r"/pay/(?:[a-z0-9]{1,12}\.)?[\w-]{1,64}", re.ASCII)
# In the Lambda package the pages sit next to this file (infra/stack.py copies them); in the repo, in ../public.
_HERE = Path(__file__).resolve().parent
PUBLIC = _HERE / "public" if (_HERE / "public").is_dir() else _HERE.parent / "public"
HTML, JS = "text/html; charset=utf-8", "text/javascript; charset=utf-8"
PAGES = {"cashier.html": HTML, "pay.html": HTML, "voice.js": JS}  # the only files ever served


class BadRequest(Exception):
    pass


class TooLarge(Exception):
    pass


def _resp(code, obj=None, headers=None):
    h = {**SECURITY, **(headers or {})}
    cognito = os.environ.get("COGNITO_URL")
    if cognito:  # the page exchanges the sign-in code with Cognito itself
        h["content-security-policy"] = h["content-security-policy"].replace("connect-src 'self'", f"connect-src 'self' {cognito}")
    if obj is None:
        return {"statusCode": code, "headers": h, "body": ""}
    h["content-type"] = "application/json"
    return {"statusCode": code, "headers": h, "body": json.dumps(obj, default=lambda d: int(d) if isinstance(d, Decimal) else str(d))}


def _static(method, path):
    """Pages and /health: no SSM or table needed, so they answer before the app is built."""
    if method != "GET":
        return None
    if path == "/health":
        return _resp(200, {"ok": True, "app": "ya-cayo"})
    if path == "/config":  # public by nature: what the browser needs to start the sign-in
        return _resp(200, {"authUrl": os.environ.get("COGNITO_URL"), "clientId": os.environ.get("COGNITO_CLIENT_ID")})
    name = "cashier.html" if path == "/" else "pay.html" if PAY_PAGE.fullmatch(path) else "voice.js" if path == "/voice.js" else None
    if not name:
        return None
    r = _resp(200, headers={"content-type": PAGES[name], "content-encoding": "gzip"})
    r["body"], r["isBase64Encoded"] = _page(name), True
    return r


@functools.cache
def _page(name):
    """Gzipped once per instance: caps the transfer of a public GET (cashier page 35 KB -> 12 KB) that abuse at the
    stage throttle would multiply (infra/README.md). ponytail: always gzip, whatever Accept-Encoding says (every
    browser accepts it, and a header the client controls must not lift the cost bound)."""
    return base64.b64encode(gzip.compress((PUBLIC / name).read_bytes(), 9, mtime=0)).decode()


def _raw(event, limit=MAX_BODY):
    b = event.get("body") or ""
    raw = base64.b64decode(b) if event.get("isBase64Encoded") else b.encode()
    if len(raw) > limit:
        raise TooLarge()
    return raw


def _json(event):
    try:
        v = json.loads(_raw(event) or b"{}")
    except (ValueError, UnicodeDecodeError):
        raise BadRequest() from None
    if not isinstance(v, dict):
        raise BadRequest()
    return v


def _live(v, now):
    return v["status"] == "pending" and now <= v["expires_at"]


def _cashier(db, order_id, o=None):
    """Cashier view: transactions as a count; the QR PNG only while the charge is live (listing stays cheap).
    o: the order as already read (listing item), to skip re-reading it."""
    now = now_sec()
    v = order_view(db, order_id, now, o=o)
    if v:
        v["checking"] = False
        if _live(v, now) and not v.get("manual_method") and not any([v.get("late"), v.get("invalid"), v.get("duplicate"), v.get("extra")]):
            v["checking"] = bool(db.get(f"PENDREC#{v['id']}"))
            if not v.get("checking"):
                v["qr_image"] = qr_image(db, v.get("qr_id"))
    if v and db.prefix:  # the shared link names its merchant; the stored TOKEN# key does not
        v["token"] = f"{db.prefix[2:-1]}.{v['token']}"
    return v and {**v, "transactions": len(v["transactions"])}

def _public(v, holder):
    """What the payer sees: no transactions or internal ids. Collected at the counter: no QR left to pay."""
    if v.get("manual_method"):
        v = {**v, "qr_image": None, "qr_string": None}
    return {"paidAtCounter": bool(v.get("manual_method")), "holder": holder, "concept": v["concept"], "amountCents": v["amount_cents"], "listCents": v.get("list_cents"), "expiresAt": v["expires_at"],
            "status": v["status"], "expired": v["expired"], "late": v["late"], "qrImage": v.get("qr_image"),
            "qrString": v.get("qr_string"),
            "invalid": bool(v.get("invalid")), "duplicate": bool(v.get("duplicate")), "extra": bool(v.get("extra"))}  # flags only: never the transactions


def _line_set(lines):
    """Comparable form of a ticket's lines; None for a charge without them."""
    if not isinstance(lines, list):
        return None
    return sorted((str(x.get("id")), str(x.get("qty"))) for x in lines if isinstance(x, dict))


def _js_round_cents(amount):
    """Math.round(Number(amount) * 100); None for what Number() would not make finite."""
    if isinstance(amount, bool) or not isinstance(amount, (int, float, str)) or amount == "":
        return None
    try:
        x = float(amount) * 100
    except (ValueError, OverflowError):  # OverflowError: an integer too big for a float
        return None
    return math.floor(x + 0.5) if math.isfinite(x) else None


def make_handler(db, pey, secret, holder="[titular por declarar]", fee=0.03, charge_mode=None, log=None, store_secret=None, agent=None, peers=None):
    """db: one merchant's view; public routes always serve it. peers(merchant_id) -> that merchant's handler or None."""
    own, directory = db.prefix[2:-1], db.for_merchant("")
    charge_mode = charge_mode_of(charge_mode)  # unknown = 'test' ($0.01)
    log = log or (lambda m: print(m, file=sys.stderr))
    agent = agent or Agent(db)  # no key: rules
    # ponytail: per-instance metrics cache, dropped on every state change this instance makes; changes made by another
    # instance or by the sweep show up within METRICS_TTL_S. A shared cache item if that lag ever matters.
    cached = {"at": None, "v": None}
    day = {"at": None, "v": None}  # /api/day: its own entry, same TTL and the same invalidation

    def stale():
        cached["at"] = day["at"] = None

    def route(event, context):
        http = event["requestContext"]["http"]
        method, path = http["method"], event.get("rawPath") or http["path"]
        headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
        r = _static(method, path)
        if r:
            return r
        hook = WEBHOOK.fullmatch(path) if method == "POST" else None
        pay = PAYMENT.fullmatch(path) if method == "GET" else None
        public = hook or pay
        if public and (public[1] or "") != own:
            # Also a switched-off merchant: its issued QRs can still be paid, and the payment must be recorded.
            mid = public[1]
            other = peers(mid) if peers and mid and directory.get(f"MERCHANT#{mid}", consistent=False) else None
            return other(event, context) if other else _resp(404)
        if hook:
            stale()
            return _resp(handle_webhook(db, pey, secret, _raw(event), headers))
        if method == "POST" and path == "/api/store":  # store server, signed; never behind the cashier PIN
            stale()
            return _resp(*store.handle(db, pey, store_secret, _raw(event), headers))
        if pay:
            o = order_by(db, f"TOKEN#{pay[2]}")
            if not o:
                return _resp(404, {"error": "no existe"})
            done = reconcile_on_read(db, pey, [o])  # webhook backup without a background process
            if done:
                stale()
            result = _public(order_view(db, o["id"], with_image=True, o=None if done else o), holder)
            if result["status"] not in ("paid", "delivered") and not any(result.get(flag) for flag in ("invalid", "late", "duplicate", "extra")) and not result["paidAtCounter"] and db.get(f"PENDREC#{o['id']}"):
                return _resp(503, {"error": "No pudimos consultar el pago. Si ya pagaste, no vuelvas a pagar."})
            return _resp(200, result)
        if not path.startswith("/api/"):
            return _resp(404)

        # Cashier: everything else requires a signed-in user of an enabled merchant.
        claims = ((event["requestContext"].get("authorizer") or {}).get("jwt") or {}).get("claims") or {}
        if not claims.get("sub"):
            return _resp(401, {"error": "inicia sesión"})
        user = directory.get(f"USER#{claims['sub']}", consistent=False) or {}
        mid = user.get("merchant")  # never defaulted: "" is a real merchant
        known = isinstance(mid, str) and (mid == "" or MERCHANT_ID.fullmatch(mid))
        enabled = known and (directory.get(f"MERCHANT#{mid}", consistent=False) or {}).get("on") is True
        other = peers(mid) if enabled and mid != own and peers else None
        if other:
            return other(event, context)
        if not enabled or mid != own:
            return _resp(403, {"error": "tu cuenta no tiene un negocio activo", "code": "no_merchant"})
        now = now_sec()

        if method == "GET" and path == "/api/metrics":
            if cached["at"] is None or now - cached["at"] >= METRICS_TTL_S:
                cached.update(at=now, v={**metrics(db, fee), "fee": fee})
            return _resp(200, cached["v"])
        if method == "GET" and path == "/api/catalog":
            version, items = load_catalog(db)
            return _resp(200, {"items": items, "version": version, "chargeMode": charge_mode, "capCents": CAP_CENTS, "agent": agent.info(), "holder": holder})  # holder: the name the payer already sees (A07)
        if method == "PUT" and path == "/api/catalog":  # the only way a price changes: the cashier presses «Guardar»
            b = _json(event)
            version, items = load_catalog(db)
            rows, error = clean_catalog(b.get("items"), items)
            if error:
                return _resp(400, {"error": error})
            if b.get("version") != version or not save_catalog(db, version, rows):
                return _resp(409, {"error": "el catálogo cambió en otra pantalla; vuelve a abrirlo"})
            return _resp(200, {"version": version + 1})
        if method == "POST" and path == "/api/agent":
            # Proposes ticket lines only; the cashier confirms and /api/orders prices them again.
            text = _json(event).get("text")
            if text_too_long(text):
                return _resp(400, {"error": "texto de hasta 300 caracteres"})  # never truncated: it could drop products
            remaining = context and (lambda: context.get_remaining_time_in_millis() / 1000)
            return _resp(200, agent.propose(text, charge_mode, remaining, load_catalog(db)[1]))
        if method == "POST" and path == "/api/catalog/photo":  # the only route with a larger body, and only after the PIN
            photo = _raw(event, PHOTO_MAX_BYTES)
            size = jpeg_size(photo)
            if not size or not all(0 < s <= PHOTO_MAX_SIDE for s in size):
                return _resp(400, {"error": f"manda una foto JPEG de hasta {PHOTO_MAX_SIDE} px por lado"})
            remaining = context and (lambda: context.get_remaining_time_in_millis() / 1000)
            r = agent.read_menu(photo, remaining)
            return _resp(503 if "error" in r else 200, r)
        if method == "POST" and path == "/api/catalog/command":  # proposes changes to the editor's draft; «Guardar» still writes
            b = _json(event)
            text, rows = b.get("text"), b.get("items")
            if text_too_long(text):
                return _resp(400, {"error": "texto de hasta 300 caracteres"})
            if not (isinstance(rows, list) and len(rows) <= MAX_PRODUCTS and all(
                    isinstance(r, dict) and isinstance(r.get("name"), str) and len(r["name"]) <= MAX_NAME
                    and (r.get("priceCents") is None or type(r["priceCents"]) is int and 0 <= r["priceCents"] <= MAX_PRICE_CENTS) for r in rows)):
                return _resp(400, {"error": f"revisa el borrador: hasta {MAX_PRODUCTS} productos con nombre y precio válidos"})
            remaining = context and (lambda: context.get_remaining_time_in_millis() / 1000)
            r = agent.edit_catalog(text, rows, remaining)
            return _resp({None: 200, "unclear": 422, "unavailable": 503}[r.get("code")], r)
        if method == "GET" and path == "/api/orders":
            # Capacity (10 RCU/WCU provisioned, polled every 3 s; budget in backend/tests/test_capacity.py): an eventually
            # consistent listing of what is shown, and reconciliation only of pending charges live or just expired (each
            # candidate costs a lease write even when taken). Older ones inside the 30-min window go to the sweep.
            now = now_sec()
            os_ = [o for o in recent_orders(db, LISTED, consistent=False) if o.get("qr_id")]
            done = reconcile_on_read(db, pey, [o for o in os_ if o["status"] == "pending" and now <= o["expires_at"] + GRACE_S])
            if done:
                stale()
            # Store orders are reconciled with the rest but not listed: the counter list and report are the counter's.
            return _resp(200, [_cashier(db, o["id"], None if o["id"] in done else o) for o in os_ if not o["attempt"].startswith("wc-")])
        if method == "GET" and path == "/api/store-orders":  # behind the PIN; read-only, apart from the counter's list and report
            return _resp(200, store.listed(db))
        if method == "POST":
            stale()  # every cashier POST may change what the metrics count
        if method == "POST" and path == "/api/orders":
            return charge(_json(event))
        if method == "GET" and path == "/api/day":
            today = (now - 6 * 3600) // 86_400  # the report is of one Mexico City day (core.day_cut): a new day is a new entry
            if day["at"] is None or now - day["at"] >= METRICS_TTL_S or day.get("d") != today:
                day.update(at=now, d=today, v=day_cut(db))  # cold cost: all RECORD items of the table (core.py), once per TTL
            return _resp(200, day["v"])
        m = ORDER.fullmatch(path)
        if m:
            oid = int(m[1])
            if not get_order(db, oid):
                return _resp(404, {"error": "no existe"})
            if method == "GET" and not m[2]:
                return _resp(200, _cashier(db, oid))
            if method == "POST" and m[2] == "deliver":
                return _resp(200, {**deliver(db, oid), "order": _cashier(db, oid)})
            if method == "POST" and m[2] == "manual":
                how = _json(event).get("method")
                if how not in BY_HAND:
                    return _resp(400, {"error": "método: cash o transfer"})
                reconcile(db, pey, oid)  # best effort: a CoDi payment already made must show up before taking cash
                got = collect_by_hand(db, oid, how)
                if got != how:
                    return _resp(409, {"error": "ese cobro ya no admite registro en caja", "order": _cashier(db, oid)})
                return _resp(200, {"recorded": True, "method": got, "order": _cashier(db, oid)})
            if method == "POST" and m[2] == "reconcile":
                r = reconcile_marking(db, pey, oid)
                return _resp(200, {"ok": r["ok"], "order": _cashier(db, oid)})
        return _resp(404)

    def sale_exists(b, how, sale):
        """The answer for a sale id already used, or None for a new one. A retry never creates a second sale."""
        rec = get_record(db, sale)
        o = None if rec and "order_id" not in rec else order_by(db, f"ATTEMPT#{sale}")
        stored = rec or o
        if not stored:
            return None
        if "lines" in b and _line_set(b["lines"]) != _line_set(stored.get("lines")):
            return _resp(409, {"error": "esta cuenta ya se usó con otros productos; revisa los cobros recientes y vacíala"})
        if rec:
            if how != rec["method"]:
                return _resp(409, {"error": f"esta venta ya se registró en {'efectivo' if rec['method'] == 'cash' else 'transferencia'}"})
            return _resp(201, {"recorded": True, "method": how})
        if how != "codi":  # a live QR only becomes a record through /manual, after the cashier confirms it on screen
            return _resp(409, {"error": "esta venta ya tiene un cobro CoDi", "code": "has_qr", "orderId": o["id"]})
        if o.get("qr_id"):
            return _resp(201, _cashier(db, o["id"]))
        return new_qr(o["concept"], o["amount_cents"], sale, {})  # stuck or in flight: uses what was stored

    def new_qr(concept, cents, sale, extra):
        r = create_order(db, pey, concept, cents, attempt=sale, max_live=MAX_LIVE, extra=extra)
        if r.get("full"):
            return _resp(409, {"error": f"máximo {MAX_LIVE} cobros vivos"})
        if r.get("collected"):
            return _resp(409, {"error": "esta venta ya se registró en caja"})
        if r.get("creating"):
            return _resp(409, {"error": "el cobro se está creando; vuelve a pulsar Cobrar en unos segundos"})
        return _resp(201, _cashier(db, r["id"]))

    def charge(b):
        """POST /api/orders. The sale id is `attempt`: one sale per id, whatever the method or the retries."""
        how = b.get("method", "codi")
        if how not in ("codi", *BY_HAND):
            return _resp(400, {"error": "método: codi, cash o transfer"})
        a = b.get("attempt")
        sale = a if isinstance(a, str) and ATTEMPT.fullmatch(a) and not a.startswith("wc-") else None
        if how != "codi" and not sale:
            return _resp(400, {"error": "falta el id de la venta"})
        if sale:
            r = sale_exists(b, how, sale)
            if r:
                return r
        sale, extra = sale or str(uuid.uuid4()), {}
        if "lines" in b:
            # Catalog ticket: amount and concept come only from the server catalog; invalid lines are rejected,
            # never downgraded to a manual charge. The version is the one the cashier saw the total with.
            version, items = load_catalog(db)
            if b.get("catalogVersion") != version:
                return _resp(409, {"error": "cambiaron los productos o precios; revisa el total", "code": "catalog_changed"})
            # Cash and transfer charge nothing, so the CoDi cap does not apply to them.
            t = build_ticket(b["lines"], charge_mode if how == "codi" else "test", items)
            if "error" in t:
                return _resp(400, {"error": t["error"]})
            concept, cents, list_cents = t["concept"], t["chargeCents"], t["listCents"]
            extra = {"lines": [{"id": x["id"], "qty": int(x["qty"])} for x in b["lines"]], "list_cents": list_cents}
        else:
            # Manual charge (labeled in the UI): free concept and amount, same cap; in 'test' it charges $0.01.
            cents = _js_round_cents(b.get("amount"))
            concept = ("" if b.get("concept") is None else str(b["concept"])).strip()[:100]
            if not concept or cents is None or cents < 1:
                return _resp(400, {"error": "concepto y monto > 0"})
            if cents > CAP_CENTS:
                return _resp(400, {"error": "el máximo por cobro es $50"})
            list_cents = cents
            if charge_mode != "live":
                cents, extra = 1, {"list_cents": list_cents}
        if how == "codi":
            return new_qr(concept, cents, sale, extra)
        if record_sale(db, sale, how, concept, list_cents, extra.get("lines")):
            return _resp(201, {"recorded": True, "method": how})
        return sale_exists(b, how, sale) or _resp(409, {"error": "vuelve a intentarlo"})  # lost a race on this sale id

    def handle(event, context=None):
        try:
            return route(event, context)
        except TooLarge:
            return _resp(413)
        except BadRequest:
            return _resp(400, {"error": "JSON inválido"})
        except Exception as e:  # never the body or credentials
            log(f"error: {type(e).__name__}: {e}")
            return _resp(502, {"error": "error al hablar con pey"})
    return handle


def _key_loader(ssm, name):
    """load_key for Agent: None only if the parameter does not exist; anything else raises (unknown, not absent)."""
    def load():
        try:
            return ssm.get_parameter(Name=name, WithDecryption=True)["Parameter"]["Value"]
        except ssm.exceptions.ParameterNotFound:
            return None
    return load


def sweep_all(directory, context, now=None, budget_s=BUDGET_S, log=None):
    """The scheduled sweep for the installation's merchant and every switched-on one, sharing one time budget. Each run
    starts with a different one, and one that fails does not stop the rest. context(id) -> {"db", "pey"} or None."""
    now = now or now_sec()
    log = log or (lambda m: print(m, file=sys.stderr))
    on = lambda mid: (directory.get(f"MERCHANT#{mid}", consistent=False) or {}).get("on") is True  # noqa: E731
    ids = [""] + [i["sk"] for i in directory.query("MERCHANTS", consistent=False) if on(i["sk"])][:MAX_MERCHANTS - 1]
    start = now // 300 % len(ids)  # the schedule runs every 5 min
    ids = ids[start:] + ids[:start]
    deadline = time.monotonic() + budget_s
    for n, mid in enumerate(ids):
        left = deadline - time.monotonic()
        if left <= 0:
            break
        try:
            c = context(mid)
            if c:
                sweep(c["db"], c["pey"], now, budget_s=left / (len(ids) - n), log=lambda m, who=mid or "-": log(f"[{who}] {m}"))  # order ids repeat across merchants
        except Exception as e:  # never the message: it could carry credentials
            log(f"sweep merchant {mid or '-'}: {type(e).__name__}")


MERCHANT_TTL_S = 300  # a rotated or deleted credential stops being used within this
MERCHANT_PARAMS = ("pey-api-key", "webhook-secret", "holder")
_app = None  # {"db", "http", "context", "exp"}; rebuilt after MERCHANT_TTL_S, so a rotated key, secret or holder name is adopted
REFRESH_RETRY_S = 60  # after a failed refresh the previous one keeps serving this long


def _load():
    """The app, rebuilt from SSM every MERCHANT_TTL_S (a rotated secret takes effect without recycling the Lambda). A refresh
    that fails keeps serving the previous one and tries again after REFRESH_RETRY_S; only a first build raises."""
    global _app
    if _app is not None and time.monotonic() >= _app.get("exp", math.inf):  # an injected app (tests) has no "exp"
        old, _app = _app, None
        try:
            return _build()
        except Exception as e:  # never the message: it could carry credentials
            _app, old["exp"] = old, time.monotonic() + REFRESH_RETRY_S
            print(f"credential refresh failed, keeping the previous ones: {type(e).__name__}", file=sys.stderr)
    return _build()


def _build():
    global _app
    if _app is None:
        import boto3
        from botocore.config import Config
        from core import Db
        from pey import PeyClient
        p = os.environ["SSM_PREFIX"]
        # Bounded: a refresh that hangs fails fast so the previous credentials still serve and the request keeps time for its own work:
        # 3 sequential reads x (1 + 1) s = 6 s, plus the reconciliation wait (BUDGET_S) and one pey page (12 s), under the 28 s Lambda timeout.
        ssm = boto3.client("ssm", config=Config(connect_timeout=1, read_timeout=1, retries={"total_max_attempts": 1}))
        get = lambda n: ssm.get_parameter(Name=p + n, WithDecryption=True)["Parameter"]["Value"]  # noqa: E731
        db = Db(boto3.resource("dynamodb").meta.client, os.environ["TABLE_NAME"])  # resource client: native types, as Db expects
        pey = PeyClient(get("pey-api-key"))
        try:
            store_secret = get("store-secret")
        except ssm.exceptions.ParameterNotFound:
            store_secret = None  # optional: without it only /api/store answers 404; cashier, payer and sweep keep working
        # The AI key is optional and read lazily by the agent with a client of its own that gives up fast: a missing or
        # slow parameter never delays webhook, store, payer or sweep.
        quick = boto3.client("ssm", config=Config(connect_timeout=2, read_timeout=2, retries={"total_max_attempts": 1}))
        fee, mode = float(os.environ.get("CARD_FEE_RATE", "0.03")), os.environ.get("CHARGE_MODE")
        config, ai_key = config_from_env(os.environ), _key_loader(quick, p + "openrouter-api-key")  # one AI key; budgets per merchant
        loaded = {}  # merchant id -> (expires, context)

        def context(mid):
            """Another merchant's own database view, pey client and handler; None if any of its parameters is missing:
            never the installation's. A failed read raises and is not remembered."""
            if not mid:
                return {"db": db, "pey": pey}
            hit = loaded.get(mid)
            if hit and time.monotonic() < hit[0]:
                return hit[1]
            names = [f"{p}merchants/{mid}/{n}" for n in MERCHANT_PARAMS]
            found = {x["Name"]: x["Value"] for x in ssm.get_parameters(Names=names, WithDecryption=True)["Parameters"]}
            if len(found) < len(names):
                return None
            key, secret, holder = (found[n] for n in names)
            mdb, mpey = db.for_merchant(mid), PeyClient(key)
            c = {"db": mdb, "pey": mpey,
                 "http": make_handler(mdb, mpey, secret, holder, fee, mode, agent=Agent(mdb, config, ai_key))}
            loaded[mid] = (time.monotonic() + MERCHANT_TTL_S, c)
            return c

        def peers(mid):
            c = context(mid)
            return c and c["http"]

        _app = {"db": db, "context": context,
                "http": make_handler(db, pey, get("webhook-secret"), os.environ.get("HOLDER_NAME") or "[titular por declarar]",
                                     fee, mode, store_secret=store_secret, agent=Agent(db, config, ai_key), peers=peers),
                "exp": time.monotonic() + MERCHANT_TTL_S}
    return _app


def handler(event, context):
    """Lambda entry for the HTTP API ($default route) and for EventBridge Scheduler ({"action": "sweep"}).
    Only API Gateway events carry requestContext, so an HTTP request can never trigger the sweep."""
    if "requestContext" not in event:
        if event.get("action") != "sweep":
            raise ValueError("unknown invocation")
        a = _load()
        sweep_all(a["db"], a["context"])
        return {"ok": True}
    r = _static(event["requestContext"]["http"]["method"], event.get("rawPath") or "")
    return r or _load()["http"](event, context)  # pages and /health answer even before the SSM parameters exist
