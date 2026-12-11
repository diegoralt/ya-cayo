"""Signed webhook, reconcile-on-read and the scheduled sweep (port of src/reconciliation.js).
The webhook only TRIGGERS an authenticated query to pey; it never marks anything paid by itself.
Correlation is ours only: QR#<qr_id> guard, or metadata.awsAttempt (never `attempt`, which is Vercel's)."""
import base64
import hashlib
import hmac
import json
import sys
import time

from core import (ONE, add_tx, adjust, get_order, is_event_processed, mark_processed, now_sec, order_by, order_sk,
                  orders_since, reconcile, record_event, reserve)
from pey import cents, unix

POST_WINDOW = 1800  # 30 min after expiry to discover late payments or second payments
MAX_PER_QUERY = 5  # orders a single read may reconcile; the rest wait for the next one
SWEEP_CAP = 5  # orders per scheduled sweep run (EventBridge, every 5 min)
# Orders the sweep scans (it reconciles only those in their window). A window ends 360 s + POST_WINDOW after the
# QR was created, so a day covers it with room. A takeover of a stuck attempt (core._claim) renews expires_at but keeps
# created_at: one taken over more than a day after its creation is reconciled only by the cashier and payer reads.
# ponytail: scans a day of orders every run (~7 RCU per 50); index orders by expires_at if the volume grows.
SWEEP_LOOKBACK = 86_400
LEASE = 30  # reservation while the attempt runs: covers pey's worst case so another read does not overlap
RETRY = 5  # after a failure the reservation is shortened to this; a cut process keeps the full lease
BUDGET_S = 8  # wait cap per read; worst case is this plus one pey query (12 s), inside the 29 s HTTP API limit
TOLERANCE = 300  # Standard Webhooks timestamp tolerance (seconds), same as the library default


def verify(secret, body, headers, now=None):
    """Standard Webhooks over the exact bytes received. Returns the parsed event, or None (-> 401, nothing written)."""
    wid, ts, sigs = (headers.get(k) for k in ("webhook-id", "webhook-timestamp", "webhook-signature"))
    if not (wid and ts and sigs) or not ts.isascii():  # int() would also take other scripts' digits
        return None
    try:
        if abs((now or now_sec()) - int(ts)) > TOLERANCE:
            return None
        key = base64.b64decode(secret.removeprefix("whsec_"))
    except ValueError:
        return None
    expected = base64.b64encode(hmac.new(key, f"{wid}.{ts}.".encode() + body, hashlib.sha256).digest()).decode()
    if not any(hmac.compare_digest(s[3:].encode(), expected.encode()) for s in sigs.split() if s.startswith("v1,")):  # bytes: str with non-ASCII raises
        return None
    try:
        return json.loads(body)
    except ValueError:
        return None


def _aws_attempt(md):
    if isinstance(md, str):
        try:
            md = json.loads(md)
        except ValueError:
            return None
    if not isinstance(md, dict):
        return None
    ext = md.get("externalMetadata")  # real pey events (18-nov payment) nest metadata there
    v = md.get("awsAttempt") or (ext.get("awsAttempt") if isinstance(ext, dict) else None)
    return v if isinstance(v, str) else None


def reconcile_marking(db, pey, order_id, now=None):
    """Reconcile leaving a durable trace: PENDREC from before calling pey until it finishes successfully."""
    db.put({"pk": f"PENDREC#{order_id}", "sk": ONE, "since": now or now_sec()})
    r = reconcile(db, pey, order_id)
    if r["ok"]:
        db.delete(f"PENDREC#{order_id}")
    return r


def handle_webhook(db, pey, secret, body, headers, now=None):
    """body: raw bytes (already base64-decoded if API Gateway flagged it); headers: lower-case names. Returns the HTTP code."""
    ev = verify(secret, body, headers, now)
    if ev is None:
        return 401
    wid = headers["webhook-id"]
    record_event(db, wid)  # «received»
    if is_event_processed(db, wid):
        return 200  # resend of something already resolved
    ev = ev if isinstance(ev, dict) else {}
    d = ev["data"] if isinstance(ev.get("data"), dict) else ev
    qr_id = d.get("codiQrId")
    if ev.get("type") != "codi.qr.payment_received" or qr_id is None:
        mark_processed(db, wid)  # foreign event: signed and done
        return 200
    qr_id = str(qr_id)
    o = order_by(db, f"QR#{qr_id}")
    if not o:
        aws = _aws_attempt(d.get("metadata"))
        head = aws.split(".")[0] if aws else ""
        p = get_order(db, int(head)) if head.isdigit() else None
        if not p or p.get("aws_attempt") != aws:
            return 200  # not ours (yet): stays received-unprocessed; reads and the sweep cover it
        if not p.get("qr_id"):
            # creator cut after pey accepted, or event ahead of the qr_id save: adopt the QR and reconcile
            db.tx(db.t_update("ORDER", "SET qr_id = :q, ver = ver + :one REMOVE creating_since, creator",
                              "attribute_not_exists(qr_id) AND ver = :ver", sk=order_sk(p["id"]), q=qr_id, one=1, ver=p["ver"]),
                  db.t_put({"pk": f"QR#{qr_id}", "sk": ONE, "order_id": p["id"]}))
            o = order_by(db, f"QR#{qr_id}")
            if not o:
                return 503  # someone saved a different QR in between: let pey retry and fall into the next case
        else:
            # payment to a QR that is no longer the order's current one: record it, no delivery; manual review
            if d.get("transactionId") is not None:
                add_tx(db, p["id"], {"id": str(d["transactionId"]), "amountCents": cents(d.get("amount") or 0),
                                     "datePaid": unix(d.get("datePaid"))}, lambda _o: "invalid")
            mark_processed(db, wid)
            return 200
    r = reconcile_marking(db, pey, o["id"])
    if not r["ok"]:
        return 503  # invites a retry (still unprocessed); reads and the sweep cover it too
    mark_processed(db, wid)
    return 200


def in_window(o, now):
    return bool(o.get("qr_id")) and now <= o["expires_at"] + POST_WINDOW


def interval(o, now):
    """After a success: live every 5 s; expired/paid/delivered inside the window every 60 s."""
    return 5 if o["status"] == "pending" and now <= o["expires_at"] else 60


def reconcile_on_read(db, pey, orders, now=None, budget_s=BUDGET_S, max_n=MAX_PER_QUERY, log=None):
    """Reconciles the due orders under a lease shared across instances. Sequential on purpose: nothing keeps
    running after the Lambda returns. Caps on orders and on wait; a failure or cut leaves the order pending.
    Returns the ids it reconciled (their state may have changed: callers re-read only those)."""
    now = now or now_sec()
    log = log or (lambda m: print(m, file=sys.stderr))
    deadline = time.monotonic() + budget_s
    done = set()
    for o in orders:
        if not in_window(o, now):
            continue
        if len(done) >= max_n or time.monotonic() >= deadline:
            break
        key = f"recon:{o['id']}"
        owner = reserve(db, key, LEASE, now)
        if not owner:
            continue
        done.add(o["id"])
        r = reconcile_marking(db, pey, o["id"], now)
        if not r["ok"]:
            log(f"reconcile order {o['id']}: {r['error']}")
        adjust(db, key, owner, now + (interval(o, now) if r["ok"] else RETRY))
    return done


def sweep(db, pey, now=None, cap=SWEEP_CAP, budget_s=BUDGET_S, log=None):
    """Scheduled backup of the webhook (AWS gets no webhook before the authority change): same window and leases.
    Least recently reconciled first (the lease's expires_at is set after every attempt), so with more orders in the
    window than `cap` the runs rotate through all of them instead of retrying the newest ones forever."""
    now = now or now_sec()
    os_ = [o for o in orders_since(db, now - SWEEP_LOOKBACK) if in_window(o, now)]
    last = {o["id"]: int((db.get(f"LIMIT#recon:{o['id']}", consistent=False) or {}).get("expires_at", 0)) for o in os_}
    os_.sort(key=lambda o: (last[o["id"]], o["id"]))  # never reconciled = 0 = first; ties: oldest first
    return reconcile_on_read(db, pey, os_, now, budget_s, cap, log)
