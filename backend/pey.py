"""pey API client (port of src/pey.js), stdlib only. Response shape of GET /transaction/codi/qr/{id} from the
2026-10-20 OpenAPI: {items:[...], nextToken|null}. Errors never carry the response body."""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal

BASE = "https://api.pey.mx"
TIMEOUTS = {"create": 15, "query": 8, "pagination": 12}  # seconds; measured 16-nov: creating a QR took 1.6–5.2 s


def unix(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return int(v)
    return int(datetime.fromisoformat(str(v).replace("Z", "+00:00")).timestamp())


def cents(amount):
    """MXN amount -> integer cents without float accumulation (half up, like Math.round for positives)."""
    return int((Decimal(str(amount)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def normalize_tx(t):
    return {"id": str(t.get("id") or t.get("transactionId")), "status": t.get("status"), "amountCents": cents(t.get("amount")),
            "currency": t.get("currency"), "datePaid": unix(t.get("datePaid"))}


class PeyError(Exception):
    pass


class PeyClient:
    def __init__(self, api_key, urlopen=urllib.request.urlopen, timeouts=None):
        if not api_key:
            raise ValueError("missing pey API key")
        self.key, self.urlopen, self.t = api_key, urlopen, {**TIMEOUTS, **(timeouts or {})}

    def _call(self, path, body=None, timeout=None):
        req = urllib.request.Request(BASE + path, data=None if body is None else json.dumps(body).encode(),
                                     method="GET" if body is None else "POST",
                                     headers={"authorization": f"Bearer {self.key}", "content-type": "application/json"})
        try:
            with self.urlopen(req, timeout=timeout or self.t["query"]) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            raise PeyError(f"pey {e.code}") from None  # no body: never leak response data
        except (TimeoutError, urllib.error.URLError) as e:
            raise PeyError("pey timeout" if "timed out" in str(e) else "pey unreachable") from None

    def create_qr(self, amount_cents, concept, expiration, num_ref, metadata):
        return self._call("/codi/qr", {"amount": amount_cents / 100, "concept": concept, "expiration": expiration,
                                       "numRef": num_ref, "metadata": metadata, "generateImage": True}, self.t["create"])

    def list_qr_transactions(self, qr_id):
        # urllib's timeout is per socket operation, so the total pagination budget is enforced here.
        out, token = [], None
        deadline = time.monotonic() + self.t["pagination"]
        while True:
            left = deadline - time.monotonic()
            if left <= 0:
                raise PeyError("pey timeout")
            q = f"?nextToken={urllib.parse.quote(token, safe='')}" if token else ""
            r = self._call(f"/transaction/codi/qr/{urllib.parse.quote(str(qr_id), safe='')}{q}", timeout=min(self.t["query"], left))
            out += [normalize_tx(t) for t in r.get("items") or []]
            token = r.get("nextToken")
            if not token:
                return out
