"""State core on DynamoDB (port of src/core.js; guarantees from docs/changes/2026-12-01-wordpress-bounty/review-codex.md).

Single table, keys pk/sk, no GSI (provisioned 10/10). Item types:
  ORDER / <id 10 digits>      order; its transactions live in its `txs` list (written with the TX# guard)
  QRIMG#<qr_id> / _           QR PNG (real pey base64: 4.4–4.7 KB), apart so an order read stays under 4 KB = 1 RCU (it is ~1.1 KB)
  COUNTER / ORDER             numeric ids (keeps /api/orders/<n> and numRef = id % 10_000_000)
  ATTEMPT#<a>, TOKEN#<t>, QR#<q>, TX#<id>, DELIVERY#<order>, EVENT#<webhook-id> / _   uniqueness guards
  SLOT#<1..MAX_LIVE> / _      live-charge quota; LIMIT#<key> / _ PIN, leases, spend; PENDREC#<order> / _
  RECORD / <sale id>          cash or transfer collected by hand (not verified); the sale id is the `attempt`. A sale
                              without a QR also holds ATTEMPT#<sale id> (no order_id), so it never gets both
Every order write is conditional on `ver` (optimistic lock, the SELECT … FOR UPDATE of Postgres).
Business time is always expires_at/lease fields in conditions; `ttl` only garbage-collects LIMIT items.
Money facts and idempotency guards never get a ttl.
Merchants: every pk above is prefixed M#<id># by Db, except the first merchant (id ""), whose keys stay as they are.
"""
import math
import re
import time
import uuid
from itertools import takewhile

from botocore.exceptions import ClientError

CREATING_TIMEOUT_S = 30  # an attempt without qr_id older than this is stuck (pey takes ≤15 s per call)
MAX_LIVE = 3
RETRIES = 5  # optimistic-lock retries before giving up (502); contention here means a burst on one order
ONE = "_"
MERCHANT_ID = re.compile(r"[a-z0-9]{1,12}", re.ASCII)  # no «#», so no id can reach another's keys


def now_sec():
    return int(time.time())


def order_sk(order_id):
    return f"{int(order_id):010d}"


class Conflict(Exception):
    """Too many lost optimistic-lock races in a row."""


class Db:
    """Thin wrapper over a boto3 DynamoDB client from a resource (native Python types in and out)."""

    def __init__(self, client, table, prefix=""):
        self.c, self.table, self.prefix = client, table, prefix

    def for_merchant(self, merchant_id):
        """A view of one merchant's keys. "" is the installation's first merchant: no prefix, so nothing is migrated."""
        if merchant_id and not MERCHANT_ID.fullmatch(merchant_id):
            raise ValueError("invalid merchant id")
        return Db(self.c, self.table, f"M#{merchant_id}#" if merchant_id else "")

    def _key(self, pk, sk):
        return {"pk": self.prefix + pk, "sk": sk}

    def _item(self, item):
        return {**item, "pk": self.prefix + item["pk"]}

    def _args(self, expr=None, cond=None, vals=None):
        a = {}
        if expr:
            a["UpdateExpression"] = expr
        if cond:
            a["ConditionExpression"] = cond
        names = {f"#{n}": n for e in (expr, cond) if e for n in re.findall(r"#(\w+)", e)}
        if names:
            a["ExpressionAttributeNames"] = names
        if vals:
            a["ExpressionAttributeValues"] = {f":{k}": v for k, v in vals.items()}
        return a

    def get(self, pk, sk=ONE, consistent=True):
        return self.c.get_item(TableName=self.table, Key=self._key(pk, sk), ConsistentRead=consistent).get("Item")

    def update(self, pk, expr, cond=None, sk=ONE, **vals):
        """Conditional update; returns the new item, or None if the condition failed."""
        try:
            return self.c.update_item(TableName=self.table, Key=self._key(pk, sk), ReturnValues="ALL_NEW",
                                      **self._args(expr, cond, vals))["Attributes"]
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return None
            raise

    def put(self, item, cond="attribute_not_exists(pk)"):
        try:
            self.c.put_item(TableName=self.table, Item=self._item(item), **self._args(cond=cond))
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def delete(self, pk, sk=ONE):
        self.c.delete_item(TableName=self.table, Key=self._key(pk, sk))

    # Transaction items
    def t_put(self, item, cond="attribute_not_exists(pk)"):
        return {"Put": {"TableName": self.table, "Item": self._item(item), **self._args(cond=cond)}}

    def t_update(self, pk, expr, cond=None, sk=ONE, **vals):
        return {"Update": {"TableName": self.table, "Key": self._key(pk, sk), **self._args(expr, cond, vals)}}

    def t_check(self, pk, cond, sk=ONE, **vals):
        return {"ConditionCheck": {"TableName": self.table, "Key": self._key(pk, sk), **self._args(cond=cond, vals=vals)}}

    def t_delete(self, pk, cond=None, sk=ONE, **vals):
        return {"Delete": {"TableName": self.table, "Key": self._key(pk, sk), **self._args(cond=cond, vals=vals)}}

    def tx(self, *items):
        """All-or-nothing. False if a condition failed or another transaction touched the same items (caller re-reads)."""
        try:
            self.c.transact_write_items(TransactItems=list(items))
            return True
        except self.c.exceptions.TransactionCanceledException as e:
            codes = {r.get("Code") for r in e.response.get("CancellationReasons", [])}
            if codes & {"ConditionalCheckFailed", "TransactionConflict"}:
                return False
            raise

    def query(self, pk, desc=False, limit=None, consistent=True, page=None):
        """limit: one read of at most that many items. page: every item, read lazily that many at a time."""
        a = {"TableName": self.table, "KeyConditionExpression": "pk = :pk", "ExpressionAttributeValues": {":pk": self.prefix + pk},
             "ConsistentRead": consistent, "ScanIndexForward": not desc}
        if limit or page:
            a["Limit"] = limit or page
        while True:
            r = self.c.query(**a)
            yield from r["Items"]
            if limit or "LastEvaluatedKey" not in r:
                return
            a["ExclusiveStartKey"] = r["LastEvaluatedKey"]


def _int(v):
    return None if v is None else int(v)


def get_order(db, order_id):
    o = db.get("ORDER", order_sk(order_id))
    return _plain(o) if o else None


def _plain(o):
    """Decimal -> int for the numeric fields; drop key attributes."""
    out = {k: v for k, v in o.items() if k not in ("pk", "sk")}
    for k in ("id", "amount_cents", "list_cents", "created_at", "expires_at", "creating_since", "paid_at", "confirmed_at", "ver", "slot"):
        if k in out:
            out[k] = _int(out[k])
    out["txs"] = [{**t, "amount_cents": _int(t["amount_cents"]), "date_paid": _int(t.get("date_paid"))} for t in out.get("txs", [])]
    return out


def order_by(db, guard):
    g = db.get(guard)
    return get_order(db, g["order_id"]) if g and "order_id" in g else None  # a sale recorded by hand has none


# ---- quota: MAX_LIVE slot items --------------------------------------------------------------------------
# A slot is free if it has no owner or its expires_at < now (== now is still occupied, as liveCharges in SQL).
# Never decided by a count: admitting is winning the conditional write on a free slot.
SLOT_FREE = "attribute_not_exists(#owner) OR expires_at < :now"


def _free_slot(db, now, max_live):
    for k in range(1, max_live + 1):
        s = db.get(f"SLOT#{k}")
        if not s or "owner" not in s or int(s["expires_at"]) < now:
            return k
    return None


def _claim_slot(db, k, order_id, now, until):
    return db.t_update(f"SLOT#{k}", "SET #owner = :o, expires_at = :e", SLOT_FREE, o=order_id, e=until, now=now)


def release_slot(db, o):
    """Frees the order's slot only if it still owns it (a reassigned slot is never touched). Best effort: the
    slot's own expiry is the backstop, so a clash with an in-flight claim transaction is not an error."""
    if o.get("slot"):
        try:
            db.update(f"SLOT#{o['slot']}", "REMOVE #owner", "#owner = :o", o=o["id"])
        except ClientError as e:
            if e.response["Error"]["Code"] != "TransactionConflictException":
                raise


# ---- orders ----------------------------------------------------------------------------------------------
def qr_image(db, qr_id):
    i = db.get(f"QRIMG#{qr_id}", consistent=False) if qr_id else None  # immutable, written before the order points to it
    return i.get("image") if i else None


def _qr(db, o):
    return {"id": o.get("qr_id"), "qrString": o.get("qr_string"), "qrImage": qr_image(db, o.get("qr_id"))}


def _claim(db, concept, amount_cents, ttl, now, attempt, max_live, extra=None):
    """Durable part of create_order: new order, takeover of a stuck one, or a verdict. Never calls pey."""
    for _ in range(RETRIES):
        g = db.get(f"ATTEMPT#{attempt}")
        creator = str(uuid.uuid4())
        if not g:
            slot = None
            if max_live:
                slot = _free_slot(db, now, max_live)
                if slot is None:
                    return {"full": True}
            oid = int(db.update("COUNTER", "ADD #n :one", sk="ORDER", one=1)["n"])  # gaps are fine
            o = {"pk": "ORDER", "sk": order_sk(oid), "id": oid, "concept": concept, "amount_cents": amount_cents,
                 "created_at": now, "expires_at": now + ttl, "token": str(uuid.uuid4()), "attempt": attempt,
                 "aws_attempt": f"{oid}.{uuid.uuid4().hex}",  # the only correlation sent to pey (metadata.awsAttempt)
                 "creating_since": now, "creator": creator, "status": "pending", "ver": 0, "txs": [], **(extra or {})}
            if slot:
                o["slot"] = slot  # before t_put, which copies the item
            items = [db.t_put(o), db.t_put({"pk": f"ATTEMPT#{attempt}", "sk": ONE, "order_id": oid}),
                     db.t_put({"pk": f"TOKEN#{o['token']}", "sk": ONE, "order_id": oid})]
            if slot:
                items.append(_claim_slot(db, slot, oid, now, now + ttl))
            if db.tx(*items):
                return {"order": _plain(o)}
            continue  # the attempt appeared or the slot was taken: re-evaluate
        if "order_id" not in g:
            return {"collected": True}  # recorded by hand: this sale never gets a QR
        o = get_order(db, g["order_id"])
        if not o:
            continue  # deleted with its guards by a pey failure in between
        if o.get("manual_method"):
            return {"collected": True}
        if o.get("qr_id"):
            return {"existing": o}
        if o["creating_since"] > now - CREATING_TIMEOUT_S:
            return {"creating": o}
        # Takeover of a stuck attempt: uses what was stored, not what the retry sends.
        upd = "SET creating_since = :now, expires_at = :e, creator = :c, ver = ver + :one"
        cond = "attribute_not_exists(qr_id) AND ver = :ver"
        vals = dict(now=now, e=now + ttl, c=creator, one=1, ver=o["ver"])
        items = []
        if max_live:
            if o["expires_at"] >= now and o.get("slot"):  # still live: it keeps (and renews) its own slot
                items.append(db.t_update(f"SLOT#{o['slot']}", "SET expires_at = :e", "#owner = :o", e=now + ttl, o=o["id"]))
            else:  # expired: counts as new, needs a free slot
                slot = _free_slot(db, now, max_live)
                if slot is None:
                    return {"full": True}
                items.append(_claim_slot(db, slot, o["id"], now, now + ttl))
                upd += ", slot = :slot"
                vals["slot"] = slot
                o["slot"] = slot
        items.insert(0, db.t_update("ORDER", upd, cond, sk=order_sk(o["id"]), **vals))
        if db.tx(*items):
            return {"order": {**o, "creator": creator, "creating_since": now, "expires_at": now + ttl}}
    raise Conflict("create_order")


def create_order(db, pey, concept, amount_cents, ttl=360, now=None, attempt=None, max_live=None, extra=None):
    """Own idempotency (pey offers none). `attempt` (client key, unique) dedupes; only the claim winner calls pey.
    Returns {id, qr} (reused: True if it already existed), {id, creating: True}, {full: True} or {collected: True}."""
    now = now or now_sec()
    attempt = attempt or str(uuid.uuid4())
    x = _claim(db, concept, amount_cents, ttl, now, attempt, max_live, extra)
    if x.get("full") or x.get("collected"):
        return x
    if "existing" in x:
        return {"id": x["existing"]["id"], "qr": _qr(db, x["existing"]), "reused": True}
    if "creating" in x:
        return {"id": x["creating"]["id"], "creating": True}
    o = x["order"]
    try:
        qr = pey.create_qr(amount_cents=o["amount_cents"], concept=o["concept"], expiration=ttl,
                           num_ref=str(o["id"] % 10_000_000), metadata={"awsAttempt": o["aws_attempt"]})
    except Exception:
        # Only the current creator deletes, and the order goes together with all its guards.
        if db.tx(db.t_delete("ORDER", "attribute_not_exists(qr_id) AND creator = :c", sk=order_sk(o["id"]), c=o["creator"]),
                 db.t_delete(f"ATTEMPT#{o['attempt']}"), db.t_delete(f"TOKEN#{o['token']}")):
            release_slot(db, o)
        raise
    qid = str(qr["id"])
    # Plain put before the save (~5 WCU; inside the transaction it would cost ~10 of the 10 provisioned). Keyed by QR,
    # so a losing creator never overwrites the winner's image; an orphan one only costs storage.
    db.put({"pk": f"QRIMG#{qid}", "sk": ONE, "image": qr.get("qrImage")}, cond=None)
    if db.tx(db.t_update("ORDER", "SET qr_id = :q, qr_string = :s, ver = ver + :one REMOVE creating_since, creator",
                         "attribute_not_exists(qr_id) AND creator = :c", sk=order_sk(o["id"]),
                         q=qid, s=qr.get("qrString"), one=1, c=o["creator"]),
             db.t_put({"pk": f"QR#{qid}", "sk": ONE, "order_id": o["id"]})):
        return {"id": o["id"], "qr": {"id": qid, "qrString": qr.get("qrString"), "qrImage": qr.get("qrImage")}}
    cur = get_order(db, o["id"])  # someone saved first (or took over): ours is discarded
    if not cur:
        raise RuntimeError("the order disappeared during creation")
    if not cur.get("qr_id"):
        return {"id": o["id"], "creating": True}
    return {"id": o["id"], "qr": _qr(db, cur), "reused": True}


# ---- payments and delivery -------------------------------------------------------------------------------
def add_tx(db, order_id, tx, classify):
    """Adds one transaction fact to an order, once ever (TX# guard), under the order's version.
    `classify(order) -> classification`; 'valid' also moves pending -> paid in the same write.
    Returns the classification, or None if the transaction was already recorded (or no order)."""
    for _ in range(RETRIES):
        o = get_order(db, order_id)
        if not o or db.get(f"TX#{tx['id']}"):
            return None
        c = classify(o)
        rec = {"transaction_id": tx["id"], "amount_cents": tx["amountCents"], "date_paid": tx.get("datePaid"), "classification": c}
        upd, vals = "SET txs = list_append(txs, :t), ver = ver + :one", dict(t=[rec], one=1, ver=o["ver"])
        if c == "valid":
            upd += ", #status = :paid, paid_at = :pa, confirmed_at = :ca"
            vals.update(paid="paid", pa=tx.get("datePaid"), ca=now_sec())
        if db.tx(db.t_put({"pk": f"TX#{tx['id']}", "sk": ONE, "order_id": order_id}),
                 db.t_update("ORDER", upd, "ver = :ver", sk=order_sk(order_id), **vals)):
            if c == "valid":
                release_slot(db, o)  # separate: a reassigned slot must not cancel the payment
            return c
    raise Conflict("add_tx")


def classify_paid(tx):
    def f(o):
        if tx["amountCents"] != o["amount_cents"] or tx.get("currency") != "MXN":
            return "invalid"
        if tx.get("datePaid") is not None and tx["datePaid"] > o["expires_at"]:
            return "late"
        if o.get("manual_method"):
            return "extra"  # already collected at the counter: never «paid», return it by hand
        return "valid" if o["status"] == "pending" else "duplicate"
    return f


def apply_transactions(db, order_id, txs):
    """Applies already-fetched transactions, oldest payment first. Never downgrades or reopens; only adds facts."""
    added = []
    for x in sorted((t for t in txs if t["status"] == "PAID"), key=lambda t: t.get("datePaid") or 0):
        x = {**x, "id": str(x["id"])}
        c = add_tx(db, order_id, x, classify_paid(x))
        if c:
            added.append({"id": x["id"], "classification": c})
    return {"added": added}


def reconcile(db, pey, order_id):
    """Queries pey (outside any write) and applies. A failed query changes nothing."""
    o = get_order(db, order_id)
    if not o or not o.get("qr_id"):
        return {"ok": False, "error": "no_qr"}
    try:
        txs = pey.list_qr_transactions(o["qr_id"])
    except Exception as e:
        return {"ok": False, "error": str(e)}
    return {"ok": True, **apply_transactions(db, order_id, txs)}


def deliver(db, order_id, now=None):
    """The only path to «delivered»: paid -> delivered and the DELIVERY# guard in one transaction."""
    ok = db.tx(db.t_update("ORDER", "SET #status = :d, ver = ver + :one", "#status = :p", sk=order_sk(order_id), d="delivered", p="paid", one=1),
               db.t_put({"pk": f"DELIVERY#{order_id}", "sk": ONE, "delivered_at": now or now_sec()}))
    return {"ok": ok}


def count_deliveries(db, order_id):
    return 1 if db.get(f"DELIVERY#{order_id}") else 0  # the guard key makes more than one impossible


def order_view(db, order_id, now=None, with_image=False, o=None):
    """with_image: also read the QR PNG (payer page, live orders on the cashier); listings skip it.
    o: the order already read (a listing item), to skip re-reading it."""
    now = now or now_sec()
    o = dict(o) if o else get_order(db, order_id)
    if not o:
        return None
    txs = o.pop("txs")
    if with_image:
        o["qr_image"] = qr_image(db, o.get("qr_id"))
    return {**o, "expired": o["status"] == "pending" and now > o["expires_at"],
            "late": any(t["classification"] == "late" for t in txs),
            "duplicate": any(t["classification"] == "duplicate" for t in txs),
            "invalid": any(t["classification"] == "invalid" for t in txs),
            "extra": any(t["classification"] == "extra" for t in txs),
            # == count_deliveries: deliver() writes «delivered» and the DELIVERY# guard in one transaction; saves a read
            "deliveries": 1 if o["status"] == "delivered" else 0, "transactions": txs}


def recent_orders(db, limit=50, consistent=True):
    # ponytail: newest `limit` orders by id; assumes fewer than 50 orders in the last ~36 min (3 live max). Page if it grows.
    return [_plain(o) for o in db.query("ORDER", desc=True, limit=limit, consistent=consistent)]


def orders_since(db, since):
    """Every order created at or after `since`, newest first, read 50 at a time (eventually consistent): unlike
    recent_orders, no fixed count can leave an order out."""
    return list(takewhile(lambda o: o["created_at"] >= since,
                          map(_plain, db.query("ORDER", desc=True, consistent=False, page=50))))


# ---- webhook events: «received» vs «processed» ------------------------------------------------------------
def record_event(db, webhook_id, now=None):
    return db.put({"pk": f"EVENT#{webhook_id}", "sk": ONE, "received_at": now or now_sec()})


def is_event_processed(db, webhook_id):
    e = db.get(f"EVENT#{webhook_id}")
    return bool(e and "processed_at" in e)


def mark_processed(db, webhook_id, now=None):
    db.update(f"EVENT#{webhook_id}", "SET processed_at = :n", "attribute_exists(pk) AND attribute_not_exists(processed_at)", n=now or now_sec())


# ---- limits ----------------------------------------------------------------------------------------------
GC_AFTER = 86_400  # ttl = business expiry + a day; deletion may lag days and never decides anything


def count_failure(db, ip, window, now=None):
    """PIN attempts per IP in a fixed window from the first one. Returns (n including this one, window end).
    Atomic increment conditioned on a live window, else reset if missing/expired. Increment first: it is the common
    case, and a failed conditional write still costs 1 WCU (the cashier sends ~1 request/s)."""
    now = now or now_sec()
    k = f"LIMIT#pin:{ip}"
    for _ in range(RETRIES):
        r = (db.update(k, "SET #value = #value + :one", "expires_at > :now", one=1, now=now)
             or db.update(k, "SET #value = :one, expires_at = :e, #ttl = :t", "attribute_not_exists(pk) OR expires_at <= :now",
                          one=1, e=now + window, t=now + window + GC_AFTER, now=now))
        if r:
            return int(r["value"]), int(r["expires_at"])
    raise Conflict("count_failure")


def refund_attempt(db, ip, until):
    """Gives back a reserved attempt, only in the window that issued it and never below zero."""
    db.update(f"LIMIT#pin:{ip}", "SET #value = #value - :one", "expires_at = :u AND #value > :zero", one=1, u=until, zero=0)


def reserve(db, key, ttl, now=None):
    """Lease: returns a random owner if taken, else None. Only the owner can adjust or release it."""
    now = now or now_sec()
    owner = str(uuid.uuid4())
    ok = db.update(f"LIMIT#{key}", "SET expires_at = :e, #owner = :o, #ttl = :t", "attribute_not_exists(pk) OR expires_at <= :now",
                   e=now + ttl, o=owner, t=now + ttl + GC_AFTER, now=now)
    return owner if ok else None


def adjust(db, key, owner, until):
    """Moves our lease's expiry (0 = release). A stale owner never touches a newer lease."""
    return db.update(f"LIMIT#{key}", "SET expires_at = :u", "#owner = :o", u=until, o=owner) is not None


def release(db, key, owner):
    return adjust(db, key, owner, 0)


def reserve_spend(db, key, amount, cap, window, now=None, rid=None):
    """Spend budget in a fixed window from the first reservation. True if `amount` fit under `cap`; never given back.
    `rid` identifies the reservation: retrying the same rid after an uncertain response never charges twice. Without it
    nothing accumulates in the item (a set of rids grows past the 10 WCU of the table after a few hundred calls)."""
    if not isinstance(amount, int) or isinstance(amount, bool) or amount < 1 or amount > cap:
        return False
    now = now or now_sec()
    k = f"LIMIT#{key}"
    mine = {"rs": {rid}} if rid else {}
    for _ in range(RETRIES):
        if db.update(k, "SET #value = :a, expires_at = :e, #ttl = :t" + (", rids = :rs" if rid else " REMOVE rids"),
                     "attribute_not_exists(pk) OR expires_at <= :now", a=amount, e=now + window, t=now + window + GC_AFTER, now=now, **mine):
            return True
        if db.update(k, "SET #value = #value + :a" + (" ADD rids :rs" if rid else ""),
                     "expires_at > :now AND #value <= :lim" + (" AND NOT contains(rids, :rid)" if rid else ""),
                     a=amount, lim=cap - amount, now=now, **mine, **({"rid": rid} if rid else {})):
            return True
        cur = db.get(k)
        if rid and cur and rid in cur.get("rids", set()):
            return True  # an earlier try of this same reservation landed
        if cur and int(cur["expires_at"]) > now:
            return False  # over the cap in the live window
    raise Conflict("reserve_spend")


# ---- records, day cut and metrics ------------------------------------------------------------------------
def _record(sale_id, method, concept, list_cents, lines, now, order_id=None):
    r = {"pk": "RECORD", "sk": sale_id, "concept": concept, "amount_cents": list_cents, "method": method, "created_at": now}
    return {**r, **({"lines": lines} if lines else {}), **({"order_id": order_id} if order_id else {})}


def record_sale(db, sale_id, method, concept, list_cents, lines=None, now=None):
    """Cash or transfer: nothing is charged or verified. False if the sale already exists (as a record or as a QR)."""
    return db.tx(db.t_put({"pk": f"ATTEMPT#{sale_id}", "sk": ONE}),
                 db.t_put(_record(sale_id, method, concept, list_cents, lines, now or now_sec())))


def get_record(db, sale_id):
    return db.get("RECORD", sale_id)


def collect_by_hand(db, order_id, method, now=None):
    """The payer of a pending QR paid at the counter: the record and the order mark in one transaction, under the order's
    version, so a CoDi payment lands either before (this refuses) or after (classified «extra»).
    Returns the method on record, or None if the order cannot be collected (paid, no QR yet, store order)."""
    for _ in range(RETRIES):
        o = get_order(db, order_id)
        if not o or o["attempt"].startswith("wc-"):
            return None
        if o.get("manual_method"):
            return o["manual_method"]
        if o["status"] != "pending" or not o.get("qr_id"):
            return None
        rec = _record(o["attempt"], method, o["concept"], o.get("list_cents", o["amount_cents"]), o.get("lines"),
                      now or now_sec(), o["id"])
        if db.tx(db.t_update("ORDER", "SET manual_method = :m, ver = ver + :one", "ver = :ver", sk=order_sk(o["id"]),
                             m=method, one=1, ver=o["ver"]), db.t_put(rec)):
            release_slot(db, o)  # not a live charge any more; reconciliation still watches it for an extra payment
            return method
    raise Conflict("collect_by_hand")


def day_cut(db, now=None):
    """Today in Mexico City. CoDi by payment date; cash and transfer by record date, apart because nothing verified them.
    Payments that are not a sale (extra, duplicate, late, invalid) are listed, never added."""
    now = now or now_sec()
    offset = 6 * 3600  # ponytail: Mexico City is UTC-6 all year since 2022; use zoneinfo if it ever changes
    start = (now - offset) // 86_400 * 86_400 + offset
    codi = {"count": 0, "cents": 0, "listCents": 0}
    manual = {m: {"count": 0, "cents": 0} for m in ("cash", "transfer")}
    exceptions, top = [], {}
    sold = lambda lines: [top.__setitem__(l["id"], top.get(l["id"], 0) + int(l["qty"])) for l in lines or []]  # noqa: E731
    # An order paid today may have been created yesterday (a QR plus its late window is well under a day).
    for o in orders_since(db, start - 86_400):
        if o["attempt"].startswith("wc-"):
            continue  # store orders belong to the store's own books, not to the counter report
        for t in o["txs"]:
            if (t["date_paid"] or o.get("confirmed_at") or o["created_at"]) < start:
                continue
            if t["classification"] == "valid":
                codi["count"] += 1
                codi["cents"] += t["amount_cents"]
                codi["listCents"] += o.get("list_cents", o["amount_cents"])
                sold(o.get("lines"))
            else:
                exceptions.append({"orderId": o["id"], "type": t["classification"], "cents": t["amount_cents"], "concept": o["concept"]})
    # ponytail: reads every record ever (one Query, paginated), like metrics; key records by date if it grows.
    for r in db.query("RECORD", consistent=False):
        if r["method"] in manual and r["created_at"] >= start:
            manual[r["method"]]["count"] += 1
            manual[r["method"]]["cents"] += int(r["amount_cents"])
            sold(r.get("lines"))
    # Units per catalog id (the page names them: a product deleted since shows as removed); never money.
    best = [{"id": i, "qty": q} for i, q in sorted(top.items(), key=lambda x: (-x[1], x[0]))[:5]]
    return {"since": start, "codi": codi, **manual, "top": best, "exceptions": exceptions}


def metrics(db, fee=0.03):
    # ponytail: reads the whole ORDER partition (one Query, paginated); fine for a single cashier. Counters if it grows.
    os_ = [_plain(o) for o in db.query("ORDER", consistent=False) if o.get("qr_id")]  # half the RCU; cached 30 s anyway
    paid = [o for o in os_ if o["status"] in ("paid", "delivered")]
    avg = lambda xs: sum(xs) / len(xs) if xs else None  # noqa: E731
    other = sum(1 for _ in db.query("RECORD", consistent=False))  # cash, transfer and the older «other» records
    delivered = sum(1 for o in os_ if o["status"] == "delivered")
    return {
        "charges": len(os_), "paid": len(paid), "delivered": delivered,
        "chargeSeconds": avg([o["paid_at"] - o["created_at"] for o in paid if o.get("paid_at") is not None]),
        "latencySeconds": avg([o["confirmed_at"] - o["paid_at"] for o in paid if o.get("paid_at") is not None]),
        "codiAcceptance": {"codi": sum(1 for o in os_ if not o.get("manual_method")), "other": other},
        "maxDeliveriesPerOrder": 1 if delivered else 0,  # DELIVERY#<order> is a unique key: never more than one
        "avoidedFeeCents": math.floor(sum(o["amount_cents"] for o in paid) * fee + 0.5),  # Math.round; assumption, not measured
    }
