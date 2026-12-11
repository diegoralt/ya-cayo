"""Several merchants in one table (plan docs/changes/2026-12-10-merchant-accounts, H1)."""
import json
import unittest

import core
from helpers import FakePey, associate, new_db, paid
from router import make_handler
from test_contracts import event
from test_webhook import SECRET

CAFE = [{"id": "cafe", "qty": 1}]


class Isolation(unittest.TestCase):
    def setUp(self):
        self.db = new_db()
        self.pey = {m: FakePey({}) for m in ("", "b")}
        associate(self.db, "user-b", "b")
        self.h = {m: make_handler(self.db.for_merchant(m), self.pey[m], SECRET, log=lambda x: None) for m in self.pey}

    def call(self, m, method, path, body=None):
        r = self.h[m](event(method, path, {}, None if body is None else json.dumps(body).encode(), sub="user-b" if m else "owner"))
        return r["statusCode"], json.loads(r["body"] or "null")

    def sell(self, m, how, sale):
        return self.call(m, "POST", "/api/orders", {"lines": CAFE, "method": how, "attempt": sale, "catalogVersion": 0})

    def test_same_ids_stay_apart_and_first_merchant_keys_are_untouched(self):
        self.assertEqual(self.sell("", "codi", "venta-0001")[0], 201)
        self.assertEqual(self.sell("b", "codi", "venta-0001")[0], 201)  # same sale id: its own QR with its own pey
        self.assertEqual((len(self.pey[""].created), len(self.pey["b"].created)), (1, 1))
        self.assertEqual(self.sell("b", "cash", "venta-0002")[0], 201)
        mine, theirs = core.get_order(self.db, 1), core.get_order(self.db.for_merchant("b"), 1)
        self.assertNotEqual(mine["token"], theirs["token"])
        self.assertEqual(self.call("", "GET", "/api/day")[1]["cash"]["count"], 0)
        self.assertEqual(self.call("b", "GET", "/api/day")[1]["cash"]["count"], 1)
        self.assertIsNone(core.order_by(self.db, f"TOKEN#{theirs['token']}"))
        self.assertEqual(self.db.get("ATTEMPT#venta-0001")["order_id"], 1)  # same key as before this change
        self.assertIsNone(self.db.get("ATTEMPT#venta-0002"))

    def test_payment_marks_only_its_own_order(self):
        self.sell("", "codi", "venta-0001")
        self.sell("b", "codi", "venta-0001")
        o = core.get_order(self.db.for_merchant("b"), 1)
        self.pey["b"].txs[o["qr_id"]] = [paid("T1", 1, o["created_at"] + 1)]
        self.assertEqual(self.call("b", "POST", "/api/orders/1/reconcile")[1]["order"]["status"], "paid")
        self.assertEqual(core.get_order(self.db, 1)["status"], "pending")

    def test_catalog_of_one_does_not_change_the_other(self):
        body = {"version": 0, "items": [{"name": "Agua", "priceCents": 1500}]}
        self.assertEqual(self.call("b", "PUT", "/api/catalog", body)[0], 200)
        self.assertEqual(self.call("", "GET", "/api/catalog")[1]["version"], 0)

    def test_merchant_id_cannot_forge_a_prefix(self):
        for bad in ("a#b", "A", "x" * 13):
            with self.assertRaises(ValueError):
                self.db.for_merchant(bad)


class Identity(unittest.TestCase):
    """One entry point (the first merchant's handler) for every signed-in user."""

    def setUp(self):
        self.db = new_db()
        associate(self.db, "user-b", "b")
        quiet = lambda x: None  # noqa: E731
        b = make_handler(self.db.for_merchant("b"), FakePey({}), SECRET, log=quiet)
        self.h = make_handler(self.db, FakePey({}), SECRET, log=quiet, peers={"b": b}.get)

    def call(self, sub, method="GET", path="/api/day", body=None, headers=None):
        r = self.h(event(method, path, headers or {}, None if body is None else json.dumps(body).encode(), sub=sub))
        return r["statusCode"], json.loads(r["body"] or "null")

    def cash(self, sub):
        return self.call(sub)[1]["cash"]["count"]

    def test_each_user_reaches_only_their_merchant_whatever_the_request_says(self):
        sale = {"lines": CAFE, "method": "cash", "attempt": "venta-0001", "catalogVersion": 0, "merchantId": ""}
        self.assertEqual(self.call("user-b", "POST", "/api/orders", sale, {"x-merchant": "", "x-pin": "1234"})[0], 201)
        self.assertEqual((self.cash("owner"), self.cash("user-b"), self.cash("owner")), (0, 1, 0))

    def test_no_cashier_route_opens_without_identity(self):
        for method, path in (("GET", "/api/metrics"), ("GET", "/api/catalog"), ("PUT", "/api/catalog"), ("POST", "/api/agent"),
                             ("POST", "/api/catalog/photo"), ("POST", "/api/catalog/command"), ("GET", "/api/orders"),
                             ("POST", "/api/orders"), ("GET", "/api/day"), ("GET", "/api/orders/1"), ("POST", "/api/orders/1/manual")):
            self.assertEqual(self.call("", method, path, headers={"x-pin": "1234"})[0], 401, path)

    def test_unassociated_switched_off_or_without_credentials_is_403_never_another_merchant(self):
        root = self.db
        root.put({"pk": "USER#no-field", "sk": "_"})
        root.put({"pk": "USER#bad-id", "sk": "_", "merchant": "b#"})
        associate(root, "user-c", "c")  # enabled, but no handler: its credentials are not loaded
        for sub in ("stranger", "no-field", "bad-id", "user-c"):
            self.assertEqual(self.call(sub)[0], 403, sub)
        self.assertEqual(self.call("user-b")[0], 200)
        associate(root, "user-b", "b", on=False)  # takes effect with the token still valid
        self.assertEqual(self.call("user-b")[0], 403)
        self.assertEqual(self.call("owner")[0], 200)


if __name__ == "__main__":
    unittest.main()
