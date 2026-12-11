"""Several merchants in one table (plan docs/changes/2026-12-10-merchant-accounts, H1)."""
import base64
import json
import os
import unittest
from unittest import mock

import boto3

import core
import router
from helpers import FakePey, associate, new_db, paid
from router import make_handler, sweep_all
from test_contracts import event
from test_webhook import SECRET, money_items, signed

SECRET_B = "whsec_" + base64.b64encode(b"merchant-b").decode()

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


class PublicRoutes(unittest.TestCase):
    """Webhook, payer link and sweep: each merchant with its own secret, key and partition."""

    def setUp(self):
        self.db = new_db()
        associate(self.db, "user-b", "b")
        self.db.put({"pk": "MERCHANTS", "sk": "b"}, cond=None)
        self.pey = {m: FakePey({}) for m in ("", "b")}
        quiet = lambda x: None  # noqa: E731
        self.b = make_handler(self.db.for_merchant("b"), self.pey["b"], SECRET_B, "Titular B", log=quiet)
        self.h = make_handler(self.db, self.pey[""], SECRET, "Titular A", log=quiet, peers={"b": self.b}.get)
        self.tokens, self.qr = {}, {}
        for m, sub in (("", "owner"), ("b", "user-b")):
            sale = {"lines": CAFE, "method": "codi", "attempt": "venta-0001", "catalogVersion": 0}
            r = self.h(event("POST", "/api/orders", {}, json.dumps(sale).encode(), sub=sub))
            self.tokens[m] = json.loads(r["body"])["token"]
            self.qr[m] = core.get_order(self.db.for_merchant(m), 1)["qr_id"]

    def get(self, path, handler=None):
        r = (handler or self.h)(event("GET", path, {}, None))
        return r["statusCode"], json.loads(r["body"] or "null")

    def hook(self, path, secret, qr, handler=None):
        body, headers = signed("msg_1", {"type": "codi.qr.payment_received", "data": {"codiQrId": qr}})
        if secret != SECRET:  # re-sign with the other merchant's secret
            import hashlib
            import hmac
            key = base64.b64decode(secret.removeprefix("whsec_"))
            msg = f"msg_1.{headers['webhook-timestamp']}.".encode() + body
            headers["webhook-signature"] = "v1," + base64.b64encode(hmac.new(key, msg, hashlib.sha256).digest()).decode()
        return (handler or self.h)(event("POST", path, headers, body))["statusCode"]

    def status(self, m):
        return core.get_order(self.db.for_merchant(m), 1)["status"]

    def test_webhook_is_accepted_only_with_that_merchants_secret(self):
        before = len(money_items(self.db))
        self.assertEqual(self.hook("/webhook/b", SECRET, self.qr["b"]), 401)
        self.assertEqual(self.hook("/webhook", SECRET_B, self.qr[""]), 401)
        self.assertEqual(self.hook("/webhook/zz", SECRET_B, self.qr["b"]), 404)
        self.assertEqual(self.hook("/webhook", SECRET, self.qr[""], handler=self.b), 404)
        self.assertEqual(len(money_items(self.db)), before)
        o = core.get_order(self.db.for_merchant("b"), 1)
        self.pey["b"].txs = {self.qr["b"]: [paid("T1", 1, o["created_at"] + 1)]}
        self.assertEqual(self.hook("/webhook/b", SECRET_B, self.qr["b"]), 200)
        self.assertEqual((self.status("b"), self.status(""), self.pey[""].queries), ("paid", "pending", []))

    def test_payer_link_names_its_merchant_and_never_crosses(self):
        mine, theirs = self.tokens[""], self.tokens["b"]
        self.assertTrue(theirs.startswith("b.") and "." not in mine)
        raw = theirs.removeprefix("b.")
        self.assertEqual(self.get(f"/api/payment/{theirs}")[1]["holder"], "Titular B")
        self.assertEqual(self.get(f"/api/payment/{mine}")[1]["holder"], "Titular A")
        for path in (f"/api/payment/b.{mine}", f"/api/payment/{raw}", f"/api/payment/zz.{raw}"):
            self.assertEqual(self.get(path)[0], 404, path)
        self.assertEqual(self.get(f"/api/payment/{mine}", handler=self.b)[0], 404)
        self.assertEqual(self.h(event("GET", f"/pay/{theirs}", {}, None))["statusCode"], 200)
        associate(self.db, "user-b", "b", on=False)  # an issued QR stays payable: its page keeps working
        self.assertEqual(self.get(f"/api/payment/{theirs}")[0], 200)

    def context(self, mid):
        return {"db": self.db.for_merchant(mid), "pey": self.pey[mid]}

    def test_sweep_covers_each_with_its_own_key_and_one_failure_stops_nobody(self):
        self.pey["b"].query_fails = True
        for run in (0, 300):  # both starting orders
            sweep_all(self.db, self.context, now=core.now_sec() + run, log=lambda x: None)
        self.assertEqual(self.pey[""].queries, [self.qr[""]] * 2)  # reached in both orderings
        self.assertEqual(set(self.pey["b"].queries), {self.qr["b"]})

    def test_sweep_skips_a_switched_off_merchant_and_survives_a_load_error(self):
        logs = []

        def context(mid):
            if not mid:
                raise RuntimeError("secret-value")
            return self.context(mid)
        sweep_all(self.db, context, log=logs.append)
        self.assertEqual(self.pey["b"].queries, [self.qr["b"]])
        self.assertEqual(logs, ["sweep merchant -: RuntimeError"])
        associate(self.db, "user-b", "b", on=False)
        self.pey["b"].queries.clear()
        sweep_all(self.db, self.context, now=core.now_sec() + 600, log=logs.append)
        self.assertEqual(self.pey["b"].queries, [])


class Loading(unittest.TestCase):
    """router._load(): another merchant's parameters, read on demand."""

    def test_missing_parameter_means_off_and_a_failed_read_is_not_remembered(self):
        params, reads, keys = {}, [], []
        exceptions = boto3.client("ssm", region_name="us-east-1", aws_access_key_id="local", aws_secret_access_key="local").exceptions

        class Ssm:
            def get_parameter(self, Name, **kw):
                return {"Parameter": {"Value": "root-" + Name}}

            def get_parameters(self, Names, **kw):
                reads.append(Names)
                if "fail" in params:
                    raise TimeoutError()
                return {"Parameters": [{"Name": n, "Value": params[n]} for n in Names if n in params]}
        Ssm.exceptions = exceptions
        env = {"SSM_PREFIX": "/y/", "TABLE_NAME": "t", "AGENT_MODEL": "m", "AGENT_DAILY_BUDGET_MICROUSD": "100",
               "AGENT_MAX_CALL_MICROUSD": "50"}
        self.addCleanup(setattr, router, "_app", None)
        router._app = None
        with mock.patch.dict(os.environ, env), mock.patch("boto3.client", lambda *a, **k: Ssm()), mock.patch("boto3.resource"), \
                mock.patch("pey.PeyClient", lambda k: keys.append(k) or FakePey({})):
            context = router._load()["context"]
            self.assertIsNone(context("b"))
            params.update({"/y/merchants/b/pey-api-key": "key-b", "/y/merchants/b/webhook-secret": SECRET_B, "fail": "1"})
            with self.assertRaises(TimeoutError):
                context("b")
            del params["fail"]
            self.assertIsNone(context("b"))  # no holder yet: never the installation's name
            params["/y/merchants/b/holder"] = "Titular B"
            first = context("b")
            self.assertEqual((first["db"].prefix, keys), ("M#b#", ["root-/y/pey-api-key", "key-b"]))
            n = len(reads)
            self.assertIs(context("b"), first)
            self.assertEqual(len(reads), n)


if __name__ == "__main__":
    unittest.main()
