"""Capacity budget of the polling paths (table provisioned at 10 RCU / 10 WCU, no autoscaling).
Measured on DynamoDB Local with ReturnConsumedCapacity (it bills eventual reads at half, as AWS); a failed conditional
write still costs 1 WCU in AWS, so the meter counts it. Real pey sizes: qrImage ~4.7 KB, qrString ~0.5 KB.
Load modeled: the cashier polls /api/orders every 3 s (public/cashier.html), up to 3 payer pages every 5 s
(public/pay.html), one WooCommerce thank-you page every 10 s and one AI capture every 10 s. The one-business budget also
keeps an /api/metrics every 2 s as headroom. Two businesses (plan 2026-12-10-merchant-accounts, decision 12): two
cashiers, 3 payer pages between both, and their costs measured on the current business (a prefix only adds key bytes)."""
import base64
import hashlib
import hmac
import json
import math
import re
import time
import unittest
from pathlib import Path

import core
import store
from helpers import claims, FakePey, new_db, paid
from agent import Agent
from router import METRICS_TTL_S, make_handler
from test_store import STORE_SECRET

READS = ("get_item", "query", "batch_get_item")
WRITES = ("update_item", "put_item", "delete_item", "transact_write_items")


class Meter:
    """Client proxy that adds up consumed capacity, including failed conditional writes (1 WCU each)."""

    def __init__(self, client):
        self._c, self.r, self.w = client, 0.0, 0.0

    @property
    def exceptions(self):
        return self._c.exceptions

    def __getattr__(self, name):
        f = getattr(self._c, name)
        if name not in READS + WRITES:
            return f

        def g(**kw):
            try:
                r = f(**kw, ReturnConsumedCapacity="TOTAL")
            except Exception:
                if name != "transact_write_items":
                    self.w += 1
                raise
            cc = r.get("ConsumedCapacity")
            for c in cc if isinstance(cc, list) else [cc] if cc else []:
                if name in READS:
                    self.r += c.get("CapacityUnits", 0)
                else:
                    self.w += c.get("CapacityUnits", 0)
            return r
        return g


class RealSizePey(FakePey):
    def create_qr(self, **kw):
        return {**super().create_qr(**kw), "qrString": "x" * 496, "qrImage": "A" * 4700}


# Ceilings per call (measured, with headroom) and the per-second projection against the provisioned 10/10.
CASHIER = (9, 4)  # cashier routes read the user directory: +1 RCU
PAYER = (4, 1)  # includes a strongly consistent pending-reconciliation read
STATUS = (4, 1)
AGENT = (2, 4)  # directory, catalog read; lock, spend (two writes inside a live window), release
METRICS = (13, 0)  # directory plus one uncached /api/metrics with 50 orders (whole ORDER and RECORD partitions)
PROVISIONED = 10


ROOT = Path(__file__).resolve().parents[2]


class StageRate(unittest.TestCase):
    """The same load in requests: it must fit the stage throttle, or polling gets 429s (rates read from the files)."""

    def test_polling_fits_the_stage_throttle(self):
        """Two cashiers at once. The stage throttle is shared: 3 live charges per business, each with its payer page
        open, would be 2.6 req/s and get 429s."""
        every = lambda f, pat: int(re.search(pat, (ROOT / f).read_text()).group(1)) / 1000  # noqa: E731
        cashier = every("public/cashier.html", r"setInterval\(refresh, (\d+)\)")
        payer = every("public/pay.html", r"setInterval\(load, (\d+)\)")
        thanks = int(re.search(r'http-equiv="refresh" content="(\d+)"',
                               (ROOT / "wordpress/ya-cayo-woocommerce/ya-cayo-woocommerce.php").read_text()).group(1))
        rate = int(re.search(r'"rate_limit": (\d+)', (ROOT / "infra/stack.py").read_text()).group(1))
        per_s = 2 / cashier + 3 / payer + 1 / thanks  # two cashier polling streams
        self.assertLess(per_s, rate, f"{per_s:.2f} req/s")


class AbuseCost(unittest.TestCase):
    """infra/README.md's worst case must bill the body size: HTTP API meters each call in 512 KB blocks up to 10 MB,
    and MAX_BODY only applies inside the Lambda, after the call was metered (Codex, pre-push review of PR #19)."""

    def test_readme_worst_case_counts_body_blocks(self):
        rate = int(re.search(r'"rate_limit": (\d+)', (ROOT / "infra/stack.py").read_text()).group(1))
        blocks = math.ceil(10 * 1024 * 1024 / (512 * 1024))  # 20 per 10 MB call
        usd = rate * 30 * 24 * 3600 * blocks / 1e6  # $1.00 per million blocks (first 300 M)
        self.assertIn(f"≈ ${usd:.0f}/mes de API Gateway", (ROOT / "infra/README.md").read_text())


class Capacity(unittest.TestCase):
    def fill(self, n):
        """n orders with a QR: 3 live, the rest expired inside the 30-min window, 5 of them paid and delivered."""
        self.db, self.pey, now = new_db(), RealSizePey(), int(time.time())
        for i in range(n):
            t = now - 60 if i >= n - 3 else now - 1000
            r = core.create_order(self.db, self.pey, "Pedido", 100, now=t)
            if i < 5:
                core.apply_transactions(self.db, r["id"], [paid(f"T{i}", 100, t + 5)])
                core.deliver(self.db, r["id"])
        store.create(self.db, self.pey, "7", "wc_order_cap7", 100, now=now - 30, max_live=None)  # a WooCommerce order, live
        self.m = Meter(self.db.c)
        self.db.c = self.m
        reply = 200, json.dumps({"choices": [{"message": {"content": '{"lines":[{"id":"cafe","qty":1}]}'}}]}).encode()
        ai = Agent(self.db, {"model": "m", "daily": 100_000, "max_call": 50}, lambda: "k", send=lambda *a: reply)
        self.h = make_handler(self.db, self.pey, "whsec_AAAA", store_secret=STORE_SECRET, agent=ai)

    def cost(self, event_fn, n=5):
        assert self.h(event_fn())["statusCode"] == 200  # warm: the first call takes the leases
        self.m.r = self.m.w = 0
        for _ in range(n):
            self.assertEqual(self.h(event_fn())["statusCode"], 200)
        return self.m.r / n, self.m.w / n

    def get(self, path, headers):
        return lambda: {"requestContext": {"http": {"method": "GET", "path": path, "sourceIp": "203.0.113.7"}, **claims("owner")},
                        "rawPath": path, "headers": headers}

    def status_event(self):
        body = json.dumps({"op": "status", "store": "wc", "order": "7", "orderKey": "wc_order_cap7", "totalCents": 100, "currency": "MXN"}).encode()
        wid, ts = "msg_cap", str(int(time.time()))
        key = base64.b64decode(STORE_SECRET.removeprefix("whsec_"))
        sig = base64.b64encode(hmac.new(key, f"{wid}.{ts}.".encode() + body, hashlib.sha256).digest()).decode()
        return {"requestContext": {"http": {"method": "POST", "path": "/api/store", "sourceIp": "198.51.100.1"}},
                "rawPath": "/api/store", "isBase64Encoded": False, "body": body.decode(),
                "headers": {"webhook-id": wid, "webhook-timestamp": ts, "webhook-signature": f"v1,{sig}"}}

    def test_polling_fits_the_provisioned_capacity(self):
        for n in (20, 50):
            with self.subTest(orders=n):
                self.fill(n)
                cashier = self.cost(self.get("/api/orders", {}))
                store_list = self.cost(self.get("/api/store-orders", {}))  # «Tienda en línea»: polled apart, every STORE_POLL_MS
                self.assertLessEqual(store_list[0], 8, "store list RCU per call")
                self.assertEqual(store_list[1], 0, "store list never writes")
                token = core.recent_orders(self.db, 1)[0]["token"]
                payer = self.cost(self.get(f"/api/payment/{token}", {}))
                status = self.cost(self.status_event)
                capture = self.cost(lambda: {"requestContext": {"http": {"method": "POST", "path": "/api/agent", "sourceIp": "203.0.113.7"}, **claims("owner")},
                                             "rawPath": "/api/agent", "headers": {}, "body": '{"text":"un caf\\u00e9"}'})
                self.m.r = self.m.w = 0
                self.h(self.get("/api/orders/1/reconcile", {})() | {"requestContext": {"http": {
                    "method": "POST", "path": "/api/orders/1/reconcile", "sourceIp": "203.0.113.7"}, **claims("owner")}})  # drops the cache
                self.m.r = self.m.w = 0
                self.assertEqual(self.h(self.get("/api/metrics", {})())["statusCode"], 200)
                metrics = (self.m.r, self.m.w)
                self.assertLessEqual(metrics[0], METRICS[0], "metrics RCU uncached")
                self.assertLessEqual(metrics[1], METRICS[1], "metrics WCU uncached")
                cached = self.cost(self.get("/api/metrics", {}))
                self.assertEqual(cached[0], 1, "a cached /api/metrics reads only the user directory (2 eventual reads)")
                for got, cap, what in ((cashier, CASHIER, "cashier"), (payer, PAYER, "payer"), (status, STATUS, "status"), (capture, AGENT, "agent")):
                    self.assertLessEqual(got[0], cap[0], f"{what} RCU per call")
                    self.assertLessEqual(got[1], cap[1], f"{what} WCU per call")
                payer_seconds = int(re.search(r"setInterval\(load, (\d+)\)", (ROOT / "public/pay.html").read_text()).group(1)) / 1000
                html_content = (ROOT / "public/cashier.html").read_text()
                cashier_seconds = int(re.search(r"setInterval\(refresh, (\d+)\)", html_content).group(1)) / 1000
                store_seconds = int(re.search(r"STORE_POLL_MS = (\d+)", html_content).group(1)) / 1000
                for i, unit in ((0, "RCU"), (1, "WCU")):
                    per_s = cashier[i] / cashier_seconds + store_list[i] / store_seconds + cached[i] / 2 + metrics[i] / METRICS_TTL_S + 3 * payer[i] / payer_seconds + status[i] / 10 + capture[i] / 10
                    self.assertLess(per_s, PROVISIONED, f"{unit}/s with {n} orders: {per_s:.1f}")
                    two = 2 * cashier[i] / cashier_seconds + 2 * store_list[i] / store_seconds + 2 * metrics[i] / METRICS_TTL_S + 3 * payer[i] / payer_seconds + status[i] / 10 + 2 * capture[i] / 10
                    self.assertLess(two, PROVISIONED, f"{unit}/s with two businesses of {n} orders: {two:.1f}")
                print(f"capacity {n} orders: cashier {cashier}, metrics {metrics} uncached / {cached} cached, payer {payer}, "
                      f"store list {store_list}, status {status}, agent {capture} (RCU, WCU per call)")


if __name__ == "__main__":
    unittest.main()
