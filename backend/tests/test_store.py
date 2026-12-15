"""WooCommerce store channel (plan H3): signed creation and status, exact amount, binding, idempotency.
The signature vector in wordpress/tests/vector.json is shared with the PHP plugin's own test."""
import base64
import hashlib
import hmac
import json
import subprocess
import time
import unittest
from pathlib import Path

import core
import store
from helpers import FakePey, new_db, paid
from reconciliation import verify
from router import make_handler
from test_contracts import event
from test_webhook import SECRET as WEBHOOK_SECRET

STORE_SECRET = "whsec_" + base64.b64encode(b"store-secret-for-tests-only-0000").decode()
VECTOR = json.loads((Path(__file__).resolve().parents[2] / "wordpress/tests/vector.json").read_text())
NOW = 1_800_000_000
PIN = "1234"


def sign(payload, ts=NOW, secret=STORE_SECRET, wid="msg_1"):
    body = json.dumps(payload).encode()
    key = base64.b64decode(secret.removeprefix("whsec_"))
    sig = base64.b64encode(hmac.new(key, f"{wid}.{ts}.".encode() + body, hashlib.sha256).digest()).decode()
    return body, {"webhook-id": wid, "webhook-timestamp": str(ts), "webhook-signature": f"v1,{sig}"}


def req(op, order="123", total=3000, key="wc_order_A123", **kw):
    return {"op": op, "store": "wc", "order": order, "orderKey": key, "totalCents": total, "currency": "MXN", **kw}


class Store(unittest.TestCase):
    def setUp(self):
        self.db, self.pey = new_db(), FakePey()

    def call(self, payload, now=NOW, **kw):
        body, h = sign(payload, ts=now, **kw)
        return store.handle(self.db, self.pey, STORE_SECRET, body, h, now)

    def test_catalog_op_is_signed_read_only_and_returns_only_id_name_price(self):
        code, r = self.call({"op": "catalog", "store": "wc"})
        self.assertEqual(code, 200)
        self.assertTrue(r["items"] and all(set(i) == {"id", "name", "priceCents"} for i in r["items"]))
        body, h = sign({"op": "catalog", "store": "wc"})
        self.assertEqual(store.handle(self.db, self.pey, STORE_SECRET, body, {}, NOW)[0], 401)
        self.assertEqual(store.handle(self.db, self.pey, None, body, h, NOW)[0], 404)  # no store-secret: nothing answers
        self.assertEqual(self.call({"op": "catalog", "store": "other"})[0], 400)
        self.assertEqual(self.pey.created, [])

    def test_store_orders_need_sign_in_and_list_only_store_charges_apart_from_the_counter(self):
        h = make_handler(self.db, self.pey, WEBHOOK_SECRET, store_secret=STORE_SECRET, log=lambda m: None)

        def get(path, sub="owner"):
            r = h(event("GET", path, {}, None, sub=sub))
            return r["statusCode"], (json.loads(r["body"]) if r.get("body") else None)

        body, sh = sign(req("create", order="7", key="wc_order_K0007"), ts=int(time.time()))
        ev = event("POST", "/api/store", sh, body, sub=None)
        self.assertEqual(h(ev)["statusCode"], 201)
        h(event("POST", "/api/orders", {}, json.dumps({"concept": "Café", "amount": 1}).encode(), sub="owner"))
        self.assertEqual(get("/api/store-orders", sub=None)[0], 401)
        code, rows = get("/api/store-orders")
        self.assertEqual((code, [x["concept"] for x in rows]), (200, ["Pedido #7"]))
        self.assertFalse({"qr_image", "token", "transactions", "qr_string"} & set(rows[0]))
        self.assertNotIn("Pedido #7", json.dumps(get("/api/orders")[1]))  # the counter's list is still the counter's

    def test_php_vector_verifies(self):
        h = {"webhook-id": VECTOR["id"], "webhook-timestamp": str(VECTOR["ts"]), "webhook-signature": VECTOR["signature"]}
        self.assertEqual(verify("whsec_" + VECTOR["key"], VECTOR["body"].encode(), h, VECTOR["ts"])["totalCents"], 3000)

    def test_missing_altered_stale_or_foreign_signature_is_401_and_charges_nothing(self):
        body, h = sign(req("create"))
        cases = [(body, {}), (body.replace(b"3000", b"0001"), h),
                 (body, {**h, "webhook-signature": "v1,AAAA"})]
        for b, hh in cases:
            self.assertEqual(store.handle(self.db, self.pey, STORE_SECRET, b, hh, NOW)[0], 401)
        self.assertEqual(store.handle(self.db, self.pey, STORE_SECRET, body, h, NOW + 301)[0], 401)  # replay after tolerance
        b, hh = sign(req("create"), secret=WEBHOOK_SECRET)  # pey's webhook secret never authenticates a store
        self.assertEqual(store.handle(self.db, self.pey, STORE_SECRET, b, hh, NOW)[0], 401)
        self.assertEqual(self.pey.created, [])

    def test_forged_cashier_headers_do_not_bypass_the_signature(self):
        h = make_handler(self.db, self.pey, WEBHOOK_SECRET, PIN, store_secret=STORE_SECRET)
        ev = {"requestContext": {"http": {"method": "POST", "path": "/api/store", "sourceIp": "203.0.113.7"}},
              "rawPath": "/api/store", "isBase64Encoded": False, "body": json.dumps(req("create")),
              "headers": {"x-pin": PIN, "x-forwarded-for": "10.0.0.1", "content-type": "application/json"}}
        self.assertEqual(h(ev)["statusCode"], 401)
        body, sh = sign(req("create"), ts=int(time.time()))
        r = h({**ev, "body": body.decode(), "headers": sh})  # signed, no PIN: the store path never needs it
        self.assertEqual(r["statusCode"], 201)
        self.assertEqual(make_handler(self.db, self.pey, WEBHOOK_SECRET, PIN)({**ev, "body": body.decode(), "headers": sh})["statusCode"], 404)
        self.assertEqual(len(self.pey.created), 1)

    def test_charges_the_exact_total_and_replay_reuses_the_intent(self):
        code, a = self.call(req("create"))
        self.assertEqual((code, a["amountCents"], a["currency"], a["status"]), (201, 3000, "MXN", "pending"))
        self.assertEqual(self.pey.created[0]["amount_cents"], 3000)  # charge_mode 'test' ($0.01) never applies here
        self.assertEqual(self.pey.created[0]["concept"], "Pedido #123")
        code, b = self.call(req("create"))  # same signed request again (replay inside the window / lost response)
        self.assertEqual((code, b["payPath"]), (201, a["payPath"]))
        self.assertEqual(len(self.pey.created), 1)

    def test_a_cent_never_marks_a_30_peso_order_paid(self):
        self.call(req("create"))
        self.pey.txs = [paid("T1", 1, NOW + 5)]
        code, s = self.call(req("status"), now=NOW + 10)
        self.assertEqual((code, s["status"], s["transactionId"]), (200, "pending", None))
        self.pey.txs = [paid("T1", 1, NOW + 5), paid("T2", 3000, NOW + 20)]
        _, s = self.call(req("status"), now=NOW + 30)  # past the 5 s lease of the live order
        self.assertEqual((s["status"], s["transactionId"], s["amountCents"]), ("paid", "T2", 3000))
        _, s = self.call(req("status", total=2999), now=NOW + 40)  # store's total changed: not this order's payment
        self.assertEqual(s["status"], "pending")

    def test_total_change_rules(self):
        _, a = self.call(req("create"))
        self.assertEqual(self.call(req("create", total=2500), now=NOW + 10)[0], 409)  # live with another total
        code, b = self.call(req("create", total=2500), now=NOW + 400)  # expired unpaid: new intent
        self.assertEqual((code, b["amountCents"]), (201, 2500))
        self.assertNotEqual(b["payPath"], a["payPath"])
        code, c = self.call(req("create", total=2500), now=NOW + 800)  # same total but expired: new QR too
        self.assertNotEqual(c["payPath"], b["payPath"])
        self.assertEqual([x["amount_cents"] for x in self.pey.created], [3000, 2500, 2500])

    def test_stuck_creation_does_not_block_a_new_total_forever(self):
        # A creator cut after the claim and before saving the QR: the order stays without qr_id.
        core._claim(self.db, "Pedido #123", 3000, 360, NOW, "wc-stuck", core.MAX_LIVE)
        self.db.update("STORE#wc:123", "SET attempt = :a, amount_cents = :c, currency = :m, #order = :o, since = :s, order_key = :k", k="wc_order_A123",
                       a="wc-stuck", c=3000, m="MXN", o="123", s=NOW)
        self.assertEqual(self.call(req("create", total=2500), now=NOW + 10)[0], 409)  # may still become live
        code, r = self.call(req("create", total=2500), now=NOW + 360 + core.CREATING_TIMEOUT_S + 1)
        self.assertEqual((code, r["amountCents"]), (201, 2500))

    def test_binding_in_flight_is_not_replaced_by_another_total(self):
        # Request A bound order 123 at $30 and paused before create_order; B arrives with $25.
        self.db.update("STORE#wc:123", "SET attempt = :a, amount_cents = :c, currency = :m, #order = :o, since = :s, order_key = :k", k="wc_order_A123",
                       a="wc-a", c=3000, m="MXN", o="123", s=NOW)
        self.assertEqual(self.call(req("create", total=2500), now=NOW + 5)[0], 409)
        self.assertEqual(self.pey.created, [])
        code, b = self.call(req("create"), now=NOW + 6)  # same total: A's own retry completes the same intent
        self.assertEqual((code, b["amountCents"]), (201, 3000))
        self.assertEqual(self.call(req("create", total=2500), now=NOW + 7)[0], 409)  # now live with a QR
        self.assertEqual(len(self.pey.created), 1)

    def _failed_creation(self):
        # The first creation failed: its order was deleted, the binding stays (since = NOW) and its claim ran out.
        self.db.update("STORE#wc:123", "SET attempt = :a, amount_cents = :c, currency = :m, #order = :o, since = :s, order_key = :k", k="wc_order_A123",
                       a="wc-a", c=3000, m="MXN", o="123", s=NOW)

    def test_retry_after_failure_renews_the_claim_before_creating(self):
        # A retries $30 at +40 and pauses right before create_order; B asks for $25 meanwhile.
        self._failed_creation()
        real, seen = store.create_order, []

        def paused(*a, **kw):
            if not seen:  # only A's call; B's (if it got this far) runs plain
                seen.append(None)
                seen[0] = self.call(req("create", total=2500), now=NOW + 41)[0]
            return real(*a, **kw)
        store.create_order = paused
        try:
            code, a = self.call(req("create"), now=NOW + 40)
        finally:
            store.create_order = real
        self.assertEqual((code, a["amountCents"], seen), (201, 3000, [409]))
        self.assertEqual([x["amount_cents"] for x in self.pey.created], [3000])

    def test_stale_read_never_overwrites_a_renewed_claim(self):
        # B ($25) read the expired claim; before B writes, A's retry ($30) renews it and creates the charge.
        self._failed_creation()
        real, first = store._current, [True]

        def interleaved(*a, **kw):
            r = real(*a, **kw)
            if first:
                first.pop()  # only B's first read; A's own call runs plain
                self.assertEqual(self.call(req("create"), now=NOW + 40)[0], 201)
            return r
        store._current = interleaved
        try:
            code, _ = self.call(req("create", total=2500), now=NOW + 41)
        finally:
            store._current = real
        self.assertEqual(code, 409)  # B re-reads after its failed compare-and-swap and finds A's live charge
        self.assertEqual([x["amount_cents"] for x in self.pey.created], [3000])
        self.assertEqual(int(self.db.get("STORE#wc:123")["amount_cents"]), 3000)

    def test_same_id_from_a_reinstalled_store_never_inherits_a_payment(self):
        # Order #123 (key A) was paid; the store is reinstalled and a new #123 (key B) has the same $30 total.
        self.call(req("create"))
        self.pey.txs = [paid("T1", 3000, NOW + 5)]
        self.assertEqual(self.call(req("status"), now=NOW + 10)[1]["status"], "paid")
        self.assertEqual(self.call(req("status", key="wc_order_B123"), now=NOW + 20)[0], 404)
        code, b = self.call(req("create", key="wc_order_B123"), now=NOW + 400)
        self.assertEqual((code, b["status"], b["transactionId"], b["orderKey"]), (201, "pending", None, "wc_order_B123"))
        self.assertEqual(len(self.pey.created), 2)
        self.assertEqual(self.call(req("status"), now=NOW + 410)[0], 404)  # A's binding is gone, never B's answer

    def test_another_orders_live_charge_is_not_replaced(self):
        self.call(req("create"))
        self.assertEqual(self.call(req("create", key="wc_order_B123"), now=NOW + 10)[0], 409)
        self.assertEqual(len(self.pey.created), 1)

    def test_paid_order_is_never_charged_again(self):
        self.call(req("create"))
        self.pey.txs = [paid("T1", 3000, NOW + 5)]
        self.call(req("status"), now=NOW + 10)
        self.assertEqual(self.call(req("create", total=2500), now=NOW + 400)[0], 409)
        code, s = self.call(req("create"), now=NOW + 400)
        self.assertEqual((code, s["status"]), (200, "paid"))
        self.assertEqual(len(self.pey.created), 1)

    def test_payment_in_time_is_found_before_rotating(self):
        self.call(req("create"))
        self.pey.txs = [paid("T1", 3000, NOW + 100)]  # paid, but nobody asked before expiry
        code, s = self.call(req("create"), now=NOW + 400)
        self.assertEqual((code, s["status"], s["transactionId"]), (200, "paid", "T1"))
        self.assertEqual(len(self.pey.created), 1)
        self.pey.query_fails = True
        self.call(req("create", order="124"))
        self.assertEqual(self.call(req("create", order="124"), now=NOW + 400)[0], 503)  # unknown: never rotate blind

    def test_payment_confirmed_while_renewing_is_not_unbound(self):
        # Codex, pre-push review of PR #19: create reads the expired charge (pey shows nothing yet); before it rebinds,
        # another request confirms the in-time payment. The rebind must fail and the answer be that payment.
        self.call(req("create"))
        real, first = store._current, [True]

        def interleaved(db, pey, bind, now):
            r = real(db, pey, bind, now)
            if first:
                first.pop()
                self.pey.txs = [paid("T1", 3000, NOW + 359)]
                core.reconcile(self.db, self.pey, r[0]["id"])  # the sweep (or a status) confirms it now
            return r
        store._current = interleaved
        try:
            code, s = self.call(req("create"), now=NOW + 361)
        finally:
            store._current = real
        self.assertEqual((code, s["status"], s["transactionId"]), (200, "paid", "T1"))
        self.assertEqual(len(self.pey.created), 1)  # no second QR
        self.assertEqual(self.call(req("status"), now=NOW + 370)[1]["status"], "paid")

    def test_status_reports_review_apart_from_paid(self):
        self.call(req("create"))
        self.pey.txs = [paid("T1", 2500, NOW + 5)]
        resp = self.call(req("status"), now=NOW + 10)
        self.assertEqual(resp[0], 200)
        self.assertEqual(resp[1]["status"], "pending")
        self.assertIs(resp[1]["review"], True)

        self.pey.txs = [paid("T2", 3000, NOW + 5), paid("T3", 3000, NOW + 6)]  # T1 is recorded already (invalid)
        resp = self.call(req("status"), now=NOW + 20)
        self.assertEqual(resp[0], 200)
        self.assertEqual(resp[1]["status"], "paid")
        self.assertEqual(resp[1]["transactionId"], "T2")
        self.assertIs(resp[1]["review"], True)

    def test_no_review_flag_without_incidents(self):
        self.call(req("create"))
        resp = self.call(req("status"), now=NOW + 10)
        self.assertEqual(resp[0], 200)
        self.assertIs(resp[1]["review"], False)

    def test_expired_charge_with_a_late_payment_is_never_renewed(self):
        self.call(req("create"))
        self.pey.txs = [paid("T1", 3000, NOW + 400)]
        resp = self.call(req("create"), now=NOW + 500)
        self.assertEqual(resp[0], 409)
        self.assertIs(resp[1]["review"], True)
        self.assertEqual(len(self.pey.created), 1)

        resp = self.call(req("status"), now=NOW + 510)
        self.assertEqual(resp[0], 200)
        self.assertEqual(resp[1]["status"], "expired")
        self.assertIs(resp[1]["review"], True)

    def test_status_polling_is_capped_and_never_creates(self):
        self.assertEqual(self.call(req("status"))[0], 404)
        self.assertEqual(self.pey.created, [])
        self.call(req("create"))
        for i in range(5):
            self.assertEqual(self.call(req("status"), now=NOW + 1)[0], 200)
        self.assertEqual(len(self.pey.queries), 1)  # shared lease: one pey query per interval

    def test_rejects_bad_fields(self):
        for p in (req("create", total=0), req("create", total=5001), req("create", total=True), req("create", total=30.0),
                  {**req("create"), "currency": "USD"}, {**req("create"), "store": "other"}, req("create", order="12a"),
                  req("create", key=None), req("create", key="short"), req("create", key="wc_order_<x>"),
                  req("refund")):
            self.assertEqual(self.call(p)[0], 400, p)
        self.assertEqual(self.pey.created, [])


    def test_upstream_failure_reaches_plugin_and_recovers_once(self):
        # Create order and assert 201
        create_response = self.call(req('create'), now=NOW)
        assert create_response[0] == 201
        created_order = create_response[1]

        # Simulate upstream failure
        self.pey.txs = [paid('T1', 3000, NOW + 2)]
        self.pey.query_fails = True

        # Call status and assert 503
        failure = self.call(req('status'), now=NOW + 3)
        assert failure[0] == 503

        # Call status again and assert 503 and no new queries
        cached = self.call(req('status'), now=NOW + 4)
        assert cached[0] == 503 and len(self.pey.queries) == 1

        # Simulate upstream recovery
        self.pey.query_fails = False
        recovery = self.call(req('status'), now=NOW + 9)
        assert recovery[0] == 200 and recovery[1]['status'] == 'paid' and recovery[1]['transactionId'] == 'T1' and recovery[1]['payPath'] == created_order['payPath']

        # Call status again and assert paid and two queries
        repeated = self.call(req('status'), now=NOW + 10)
        assert repeated[1]['status'] == 'paid' and len(self.pey.queries) == 2 and len(self.pey.created) == 1

        # Run PHP fixture to validate HTML output
        steps = [{'code': code, 'body': body} for code, body in (failure, cached, recovery, repeated)]
        root = Path(__file__).resolve().parents[2]
        result = subprocess.run(['docker', 'run', '--rm', '--network', 'none', '-i', '-v', str(root / 'wordpress') + ':/w:ro', 'php:8.3.14-cli', 'php', '/w/tests/store-response-test.php'], input=json.dumps(steps), text=True, capture_output=True, timeout=60)
        assert result.returncode == 0, f"Error: {result.stderr}"
        rendered = json.loads(result.stdout)
        assert len(rendered) == 4

        # Validate first two entries
        for entry in rendered[:2]:
            assert entry['status'] is None and entry['paid'] is False and entry['completions'] == 0 and 'No pudimos consultar' in entry['html'] and 'no vuelvas a pagar' in entry['html'] and 'Pagar con CoDi' not in entry['html']

        # Validate last two entries
        for entry in rendered[2:]:
            assert entry['status'] == 'paid' and entry['paid'] is True and entry['completions'] == 1 and 'Pago confirmado' in entry['html']

    def test_known_payment_facts_survive_upstream_failure(self):
        for amount, expected_status, expected_review in [(3000, 'paid', False), (2500, 'pending', True)]:
            with self.subTest(amount=amount, expected_status=expected_status, expected_review=expected_review):
                self.setUp()
                self.call(req('create'), now=NOW)
                self.pey.txs = [paid('T1', amount, NOW + 2)]
                status, body = self.call(req('status'), now=NOW + 3)
                self.assertEqual(status, 200)
                self.assertEqual(body['status'], expected_status)
                self.assertIs(body['review'], expected_review)
                self.pey.query_fails = True
                status, body = self.call(req('status'), now=NOW + 9)
                self.assertEqual(status, 200)
                self.assertEqual(body['status'], expected_status)
                self.assertIs(body['review'], expected_review)
                if expected_status == 'paid':
                    self.assertEqual(body['transactionId'], 'T1')
                else:
                    self.assertIsNone(body['transactionId'])
                self.assertEqual(len(self.pey.queries), 2)
                attempt = self.db.get('STORE#wc:123')['attempt']
                bound_order = core.order_by(self.db, 'ATTEMPT#' + attempt)['id']
                self.assertIsNotNone(self.db.get(f'PENDREC#{bound_order}'))

    def test_shared_reconcile_failure_stays_unknown_during_lease(self):
        from reconciliation import reconcile_on_read
        self.setUp()
        self.call(req('create'), now=NOW)
        bind = self.db.get('STORE#wc:123')
        order = core.order_by(self.db, 'ATTEMPT#' + bind['attempt'])
        self.pey.txs = [paid('T1', 3000, NOW + 1)]
        self.pey.query_fails = True
        reconcile_on_read(self.db, self.pey, [order], now=NOW + 2, log=lambda _: None)
        status, body = self.call(req('status'), now=NOW + 3)
        self.assertEqual(status, 503)
        self.assertEqual(len(self.pey.queries), 1)
        self.pey.query_fails = False
        status, body = self.call(req('status'), now=NOW + 8)
        self.assertEqual(status, 200)
        self.assertEqual(body['transactionId'], 'T1')
        self.assertEqual(len(self.pey.queries), 2)
        self.assertEqual(len(self.pey.created), 1)

if __name__ == "__main__":
    unittest.main()
