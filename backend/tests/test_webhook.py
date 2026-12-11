"""Standard Webhooks verification, anchored to a vector signed by the Node `standardwebhooks` library."""
import base64
import hashlib
import hmac
import json
import time
import unittest
from pathlib import Path

from helpers import FakePey, new_db
from reconciliation import handle_webhook, verify

RAW = json.loads((Path(__file__).resolve().parents[2] / "test/contracts/http.json").read_text())["config"]["webhookSecretRaw"]
SECRET = "whsec_" + base64.b64encode(RAW.encode()).decode()  # built at runtime: no literal secret in the repo

# Signed with `new Webhook(SECRET).sign('msg_vector', new Date(1764800000e3), BODY)` from node_modules/standardwebhooks.
VECTOR = {"id": "msg_vector", "ts": 1764800000, "sig": "v1,5n8aK2D7D4twezQ1Prrq0GFlCTQ+Iw3yBldRsu7GbOU=",
          "body": b'{"type":"codi.qr.payment_received","data":{"codiQrId":"QR1","transactionId":"T1","amount":1}}'}


def signed(wid, event, ts=None):
    """(body bytes, headers) for a validly signed event; the vector test keeps this helper honest."""
    body, ts = json.dumps(event).encode(), str(ts or int(time.time()))
    key = base64.b64decode(SECRET.removeprefix("whsec_"))
    sig = base64.b64encode(hmac.new(key, f"{wid}.{ts}.".encode() + body, hashlib.sha256).digest()).decode()
    return body, {"webhook-id": wid, "webhook-timestamp": ts, "webhook-signature": f"v1,{sig}"}


def vector_headers(sig=VECTOR["sig"]):
    return {"webhook-id": VECTOR["id"], "webhook-timestamp": str(VECTOR["ts"]), "webhook-signature": sig}


def money_items(db):
    """Everything in the table but the user directory new_db() writes."""
    return [i for i in db.c.scan(TableName=db.table)["Items"] if not i["pk"].startswith(("USER#", "MERCHANT#"))]


class Signature(unittest.TestCase):
    def test_node_vector_verifies(self):
        ev = verify(SECRET, VECTOR["body"], vector_headers(), now=VECTOR["ts"] + 10)
        self.assertEqual(ev["data"]["codiQrId"], "QR1")
        self.assertIsNotNone(verify(SECRET, VECTOR["body"], vector_headers("v1,bad v1," + VECTOR["sig"][3:]), now=VECTOR["ts"]))

    def test_rejections(self):
        h, b, t = vector_headers(), VECTOR["body"], VECTOR["ts"]
        self.assertIsNone(verify(SECRET, b + b" ", h, now=t))  # altered bytes
        self.assertIsNone(verify(SECRET, b, {**h, "webhook-id": "msg_other"}, now=t))
        self.assertIsNone(verify(SECRET, b, {}, now=t))
        self.assertIsNone(verify(SECRET, b, {**h, "webhook-signature": "v2," + VECTOR["sig"][3:]}, now=t))
        self.assertIsNone(verify(SECRET, b, {**h, "webhook-timestamp": "abc"}, now=t))
        self.assertIsNone(verify(SECRET, b, h, now=t + 301))  # replay outside the tolerance
        self.assertIsNone(verify(SECRET, b, h, now=t - 301))
        self.assertIsNone(verify("whsec_" + base64.b64encode(b"otro").decode(), b, h, now=t))

    def test_bad_signature_writes_nothing(self):
        db = new_db()
        body, h = signed("msg_x", {"type": "codi.qr.payment_received", "data": {"codiQrId": "QR1"}})
        for hh, bb in (({}, body), (h, body + b" ")):
            self.assertEqual(handle_webhook(db, FakePey(), SECRET, bb, hh), 401)
        self.assertEqual(money_items(db), [])

    def test_foreign_event_is_processed_without_effect(self):
        db = new_db()
        self.assertEqual(handle_webhook(db, FakePey(), SECRET, *signed("msg_o", {"type": "bank.account.updated", "data": {}})), 200)
        self.assertEqual(handle_webhook(db, FakePey(), SECRET, *signed("msg_l", [1, 2])), 200)
        self.assertEqual({i["pk"] for i in money_items(db)}, {"EVENT#msg_o", "EVENT#msg_l"})


if __name__ == "__main__":
    unittest.main()
