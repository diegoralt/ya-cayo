"""Regressions for the security audit of 2026-12-11 (docs/changes/2026-12-11-security-audit-fixes): invalid input is a 4xx, never a 502."""
import base64
import contextlib
import hashlib
import hmac
import io
import json
import os
import time
import unittest
from types import SimpleNamespace
from unittest import mock

import core
import helpers
import router
from helpers import FakePey, new_db
from pey import TIMEOUTS
from reconciliation import BUDGET_S, handle_webhook
from router import make_handler
from test_contracts import event
from test_webhook import SECRET, signed

BIG = 10 ** 400  # an integer no float can hold


class InvalidInputIsA4xx(unittest.TestCase):
    def setUp(self):
        self.pey = FakePey()
        self.h = make_handler(new_db(), self.pey, SECRET, log=lambda m: None)

    def call(self, method, path, body=None, headers=None, sub="owner"):
        raw = json.dumps(body).encode() if body is not None and not isinstance(body, bytes) else body
        return self.h(event(method, path, headers or {}, raw, sub=sub))

    def test_huge_quantity_price_and_amount(self):
        for body in ({"amount": BIG, "concept": "x"}, {"amount": "1" * 400, "concept": "x"}):
            self.assertEqual(self.call("POST", "/api/orders", body)["statusCode"], 400, body)
        r = self.call("POST", "/api/orders", {"lines": [{"id": "cafe", "qty": BIG}], "catalogVersion": 0})
        self.assertIn(r["statusCode"], (400, 409))  # 409 if the catalog version is checked first; never 502
        self.assertEqual(self.call("PUT", "/api/catalog", {"items": [{"id": "x", "name": "x", "priceCents": BIG}], "version": 0})["statusCode"], 400)
        self.assertEqual(self.pey.created, [])

    def test_overlong_ids_and_tokens(self):
        self.assertEqual(self.call("GET", "/api/orders/" + "9" * 1000)["statusCode"], 404)
        self.assertEqual(self.call("POST", "/api/orders/" + "9" * 1000 + "/deliver")["statusCode"], 404)
        self.assertEqual(self.call("GET", "/api/payment/" + "a" * 3000, sub=None)["statusCode"], 401)  # no longer a public route
        self.assertEqual(self.call("GET", "/api/payment/" + "a" * 36, sub=None)["statusCode"], 404)  # a real-looking token: public, unknown

    def test_non_ascii_signature_and_timestamp(self):
        body, hd = signed("msg_u", {"type": "codi.qr.payment_received", "data": {"codiQrId": "QR1"}})
        db = new_db()
        for bad in ({**hd, "webhook-signature": "v1,é" + hd["webhook-signature"][3:]},
                    {**hd, "webhook-timestamp": hd["webhook-timestamp"].translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))}):
            self.assertEqual(handle_webhook(db, FakePey(), SECRET, body, bad), 401)
        self.assertEqual(self.call("POST", "/webhook", body, {**hd, "webhook-signature": "v1,é"})["statusCode"], 401)
        self.assertEqual(handle_webhook(db, FakePey(), SECRET, body, hd), 200)  # the valid one still works

    def test_security_headers_everywhere(self):
        for r in (self.call("GET", "/health", sub=None), self.call("GET", "/api/orders", sub="nobody"), self.call("GET", "/nope", sub=None),
                  self.call("POST", "/api/orders", b"[1]")):
            hd = r["headers"]
            self.assertEqual(hd["strict-transport-security"], "max-age=31536000")
            self.assertNotIn("includeSubDomains", hd["strict-transport-security"])
            self.assertIn("geolocation=()", hd["permissions-policy"])
            self.assertNotIn("microphone", hd["permissions-policy"])  # voice needs it
            self.assertNotIn("camera", hd["permissions-policy"])  # so does the menu photo


class DayReportIsCached(unittest.TestCase):
    def test_one_read_per_ttl_invalidated_by_a_change(self):
        db, clock = new_db(), [1_000_000]
        h = make_handler(db, FakePey(), SECRET, log=lambda m: None)
        get = lambda: json.loads(h(event("GET", "/api/day", {}, None))["body"])  # noqa: E731
        with mock.patch.object(router, "now_sec", lambda: clock[0]), mock.patch.object(router, "day_cut", wraps=router.day_cut) as cut:
            first = get()
            self.assertEqual(get(), first)
            self.assertEqual(cut.call_count, 1)  # two reads, one computation
            clock[0] += router.METRICS_TTL_S
            get()
            self.assertEqual(cut.call_count, 2)  # the TTL expired
            sale = {"concept": "pan", "amount": 12, "method": "cash", "attempt": "sale-audit-1"}
            self.assertEqual(h(event("POST", "/api/orders", {}, json.dumps(sale).encode()))["statusCode"], 201)
            after = get()
            self.assertEqual(cut.call_count, 3)  # a cashier write invalidates it
            self.assertNotEqual(after, first)
            self.assertEqual(after["cash"]["count"], 1)  # the full result, never truncated
            h(event("GET", "/api/metrics", {}, None))
            self.assertEqual(get(), after)  # metrics and day do not share one entry

    def test_a_new_mexico_city_day_is_never_served_from_yesterdays_entry(self):
        db = new_db()
        h = make_handler(db, FakePey(), SECRET, log=lambda m: None)
        midnight = 1_800_000_000 // 86_400 * 86_400 + 6 * 3600  # 00:00 in Mexico City (UTC-6)
        clock = [midnight - 10]
        get = lambda: json.loads(h(event("GET", "/api/day", {}, None))["body"])  # noqa: E731
        with mock.patch.object(router, "now_sec", lambda: clock[0]), mock.patch.object(core, "now_sec", lambda: clock[0]):
            sale = {"concept": "pan", "amount": 12, "method": "cash", "attempt": "sale-day-1"}
            self.assertEqual(h(event("POST", "/api/orders", {}, json.dumps(sale).encode()))["statusCode"], 201)
            yesterday = get()
            clock[0] = midnight + 1  # 11 s later: inside the 30 s TTL, but another day
            today = get()
        self.assertNotEqual(today["since"], yesterday["since"])
        self.assertEqual(today["since"], midnight)


K1, K2 = "key-one", "key-two"
S1 = "whsec_" + base64.b64encode(b"webhook-secret-one-32-bytes-xxxxx").decode()
S2 = "whsec_" + base64.b64encode(b"webhook-secret-two-32-bytes-xxxxx").decode()


def hook(secret, wid="msg_r"):
    body, ts = json.dumps({"type": "other.event", "data": {}}).encode(), str(int(time.time()))
    key = base64.b64decode(secret.removeprefix("whsec_"))
    sig = base64.b64encode(hmac.new(key, f"{wid}.{ts}.".encode() + body, hashlib.sha256).digest()).decode()
    return event("POST", "/webhook", {"webhook-id": wid, "webhook-timestamp": ts, "webhook-signature": "v1," + sig}, body, sub=None)


class RotatedCredentials(unittest.TestCase):
    """The installation's own pey key and webhook secret follow SSM within MERCHANT_TTL_S, on a warm instance, by HTTP and by sweep."""

    def setUp(self):
        self.values, self.reads, self.configs, self.keys, self.broken = {"pey-api-key": K1, "webhook-secret": S1, "holder": "T"}, [], [], [], [False]
        self.clock = [5000.0]
        values, reads, configs, broken = self.values, self.reads, self.configs, self.broken

        class NotFound(Exception):
            pass

        class Ssm:
            exceptions = SimpleNamespace(ParameterNotFound=NotFound)

            def get_parameter(self, Name, **kw):
                name = Name.rsplit("/", 1)[-1]
                if broken[0] == "slow":
                    raise TimeoutError("read timeout")
                if broken[0]:
                    raise ConnectionError("ssm down")
                reads.append(name)
                if name not in values:
                    raise NotFound()
                return {"Parameter": {"Value": values[name]}}

        def client(service, config=None):
            configs.append(config)
            return Ssm()
        env = {"SSM_PREFIX": "/y/", "TABLE_NAME": new_db().table}
        patches = [mock.patch.dict(os.environ, env), mock.patch("boto3.client", client),
                   mock.patch("boto3.resource", return_value=SimpleNamespace(meta=SimpleNamespace(client=helpers._client))),
                   mock.patch.object(router.time, "monotonic", lambda: self.clock[0]),
                   mock.patch("pey.PeyClient", lambda key: self.keys.append(key) or FakePey())]
        for m in patches:
            m.start()
            self.addCleanup(m.stop)
        self.addCleanup(setattr, router, "_app", None)
        router._app = None

    def code(self, secret):
        return router.handler(hook(secret), None)["statusCode"]

    def rotate(self):
        self.values.update({"pey-api-key": K2, "webhook-secret": S2})

    def test_http_adopts_the_rotation_only_after_the_ttl(self):
        self.assertEqual((self.code(S1), self.code(S2)), (200, 401))
        n = len(self.reads)
        self.rotate()
        self.clock[0] += router.MERCHANT_TTL_S - 1
        self.assertEqual((self.code(S1), len(self.reads)), (200, n))  # warm: no SSM read before the TTL
        self.clock[0] += 2
        self.assertEqual((self.code(S2), self.code(S1)), (200, 401))  # the old secret stops working
        self.assertEqual(self.keys[-1], K2)

    def test_sweep_uses_the_rotated_key_too(self):
        router.handler({"action": "sweep"}, None)
        self.assertEqual(self.keys[-1], K1)
        self.rotate()
        self.clock[0] += router.MERCHANT_TTL_S + 1
        router.handler({"action": "sweep"}, None)
        self.assertEqual(self.keys[-1], K2)
        self.assertEqual(router._app["context"]("")["pey"].__class__, FakePey)

    def test_failed_refresh_keeps_serving_and_retries_after_a_minute(self):
        self.code(S1)
        self.rotate()
        self.clock[0] += router.MERCHANT_TTL_S + 1
        for why in (True, "slow"):
            self.broken[0] = why
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(self.code(S1), 200)  # the previous credentials keep serving
                n = len(self.reads)
                self.clock[0] += router.REFRESH_RETRY_S - 1
                self.assertEqual(self.code(S1), 200)
            self.assertEqual(len(self.reads), n)  # no new attempt before the retry delay
            self.assertNotIn(K1, err.getvalue() + S1)  # only the exception type is logged
            self.assertNotIn("ssm down", err.getvalue())
            self.clock[0] += 2
        self.broken[0] = False
        self.assertEqual((self.code(S2), self.code(S1)), (200, 401))  # SSM is back: the rotation lands

    def test_first_build_failure_still_raises_and_clients_are_bounded(self):
        self.broken[0] = True
        with self.assertRaises(ConnectionError):
            router._load()
        self.broken[0] = False
        router._load()
        main = next(c for c in self.configs if c.retries["total_max_attempts"] == 1 and c.read_timeout != 2)
        worst_refresh = 3 * (main.connect_timeout + main.read_timeout)  # pey key, webhook secret, store secret: sequential
        # refresh + the reconciliation wait + one pey page must finish inside the Lambda timeout (28 s) with margin
        self.assertLess(worst_refresh + BUDGET_S + TIMEOUTS["pagination"], 28 - 1)


if __name__ == "__main__":
    unittest.main()
