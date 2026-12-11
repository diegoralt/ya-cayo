"""One sale per cart, cash and transfer by hand, and the day cut (plan docs/changes/2026-12-08-voice-checkout, H2)."""
import json
import unittest

import core
from helpers import FakePey, new_db, once_before_tx, paid
from router import make_handler
from test_contracts import event
from test_webhook import SECRET

CAFE = [{"id": "cafe", "qty": 1}]  # $30.00 in the seed catalog


class Sales(unittest.TestCase):
    def setUp(self):
        self.db, self.pey = new_db(), FakePey({})
        self.h = make_handler(self.db, self.pey, SECRET, "1234", charge_mode="test", log=lambda m: None)

    def call(self, method, path, body=None):
        r = self.h(event(method, path, {"x-pin": "1234"}, None if body is None else json.dumps(body).encode()))
        return r["statusCode"], json.loads(r["body"] or "null")

    def sell(self, how="codi", sale="venta-0001", lines=CAFE, version=0):
        return self.call("POST", "/api/orders", {"lines": lines, "method": how, "attempt": sale, "catalogVersion": version})

    def pay(self, oid, tx="T1", cents=1):
        o = core.get_order(self.db, oid)
        self.pey.txs[o["qr_id"]] = [paid(tx, cents, o["created_at"] + 1)]
        return self.call("POST", f"/api/orders/{oid}/reconcile")[1]["order"]

    def test_retry_and_method_change_keep_one_sale(self):
        self.assertEqual(self.sell("cash")[1], {"recorded": True, "method": "cash"})
        self.assertEqual(self.sell("cash")[0], 201)
        self.assertEqual(self.sell("transfer")[0], 409)
        self.assertEqual(self.sell("codi")[0], 409)
        self.assertEqual(self.sell("cash", lines=[{"id": "cafe", "qty": 2}])[0], 409)  # same id, other cart
        self.assertEqual(self.pey.created, [])
        self.assertIsNone(core.order_by(self.db, "ATTEMPT#venta-0001"))
        d = self.call("GET", "/api/day")[1]
        self.assertEqual((d["cash"], d["transfer"]["count"], d["codi"]["count"]), ({"count": 1, "cents": 3000}, 0, 0))

    def test_over_the_codi_cap_can_still_be_paid_by_hand(self):
        self.h = make_handler(self.db, self.pey, SECRET, "1234", charge_mode="live", log=lambda m: None)
        p = self.call("POST", "/api/agent", {"text": "dos cafés"})[1]  # $60.00
        self.assertEqual((p["listCents"], p["incomplete"], p["doubts"]), (6000, False, []))
        lines = [{"id": x["id"], "qty": x["qty"]} for x in p["lines"]]
        self.assertEqual(self.sell("codi", lines=lines)[0], 400)
        self.assertEqual(self.sell("cash", lines=lines)[1], {"recorded": True, "method": "cash"})

    def test_price_change_after_the_total(self):
        code, o = self.sell()
        self.assertEqual((code, o["amount_cents"], o["list_cents"]), (201, 1, 3000))
        swapped = [{"id": "cafe", "name": "Café", "priceCents": 4000}, {"id": "capu", "name": "Capuchino", "priceCents": 3000}]
        self.assertEqual(self.call("PUT", "/api/catalog", {"version": 0, "items": swapped})[0], 200)
        for how in ("codi", "cash"):  # even if the sum could be the same
            code, body = self.sell(how, "venta-0002")
            self.assertEqual((code, body["code"]), (409, "catalog_changed"))
        self.assertEqual((self.sell()[0], self.sell()[1]["id"]), (201, o["id"]))  # retrying a created sale is not a 409

    def test_cash_over_a_live_qr_then_codi_arrives(self):
        oid = self.sell()[1]["id"]
        code, body = self.sell("cash")
        self.assertEqual((code, body["code"], body["orderId"]), (409, "has_qr", oid))
        for _ in range(2):
            code, body = self.call("POST", f"/api/orders/{oid}/manual", {"method": "cash"})
            self.assertEqual((code, body["order"]["manual_method"]), (200, "cash"))
        self.assertEqual(self.call("POST", f"/api/orders/{oid}/manual", {"method": "transfer"})[0], 409)
        self.assertEqual(self.sell("codi")[0], 409)
        o = self.pay(oid)
        self.assertEqual((o["status"], o["extra"]), ("pending", True))
        self.assertFalse(self.call("POST", f"/api/orders/{oid}/deliver")[1]["ok"])
        d = self.call("GET", "/api/day")[1]
        self.assertEqual((d["cash"], d["codi"]["count"]), ({"count": 1, "cents": 3000}, 0))
        self.assertEqual([x["type"] for x in d["exceptions"]], ["extra"])

    def test_a_paid_order_takes_no_cash_even_if_the_server_had_not_seen_it(self):
        oid = self.sell()[1]["id"]
        o = core.get_order(self.db, oid)
        self.pey.txs[o["qr_id"]] = [paid("T1", 1, o["created_at"] + 1)]
        code, body = self.call("POST", f"/api/orders/{oid}/manual", {"method": "cash"})
        self.assertEqual((code, body["order"]["status"]), (409, "paid"))
        self.assertIsNone(core.get_record(self.db, "venta-0001"))

    def test_payment_racing_the_cash_record(self):
        oid = self.sell()[1]["id"]
        once_before_tx(self.db, lambda: core.apply_transactions(self.db, oid, [paid("T1", 1, core.now_sec())]))
        self.assertIsNone(core.collect_by_hand(self.db, oid, "cash"))
        self.assertEqual(core.get_order(self.db, oid)["status"], "paid")

    def test_cash_and_codi_racing_for_one_sale_id(self):
        once_before_tx(self.db, lambda: core.record_sale(self.db, "venta-0001", "cash", "t", 3000))
        self.assertEqual(self.sell("codi")[0], 409)
        self.assertEqual(self.pey.created, [])

    def test_wrong_amount_is_shown_and_store_orders_take_no_cash(self):
        oid = self.sell()[1]["id"]
        o = self.pay(oid, cents=2)
        self.assertEqual((o["status"], o["invalid"]), ("pending", True))
        wc = core.create_order(self.db, self.pey, "Pedido #1", 100, attempt="wc-" + "a" * 32)["id"]
        self.assertEqual(self.call("POST", f"/api/orders/{wc}/manual", {"method": "cash"})[0], 409)
        self.assertEqual(self.sell("cash", "wc-" + "a" * 32)[0], 400)

    def test_store_orders_stay_out_of_the_counter_list_and_report(self):
        wc = core.create_order(self.db, self.pey, "Pedido #1", 100, attempt="wc-" + "b" * 32)["id"]
        core.apply_transactions(self.db, wc, [paid("T1", 100, core.now_sec())])
        self.assertEqual(self.call("GET", "/api/orders")[1], [])
        d = self.call("GET", "/api/day")[1]
        self.assertEqual((d["codi"]["count"], d["exceptions"]), (0, []))

    def test_day_cut_at_mexico_city_midnight(self):
        midnight = 1_765_173_600  # 2025-12-08 00:00 in Mexico City (06:00 UTC)
        for i, at in enumerate((midnight - 1, midnight)):
            core.record_sale(self.db, f"cash-sale-{i}", "cash", "t", 100 + i, now=at)
        late_night = core.create_order(self.db, self.pey, "t", 500, now=midnight - 100)["id"]
        core.apply_transactions(self.db, late_night, [paid("T1", 500, midnight + 5), paid("T2", 500, midnight + 6)])
        d = core.day_cut(self.db, now=midnight + 3600)
        self.assertEqual((d["since"], d["cash"], d["codi"]), (midnight, {"count": 1, "cents": 101},
                                                             {"count": 1, "cents": 500, "listCents": 500}))
        self.assertEqual([x["type"] for x in d["exceptions"]], ["duplicate"])

    def test_day_cut_counts_the_best_sellers_once(self):
        now = core.now_sec()
        core.record_sale(self.db, "cash-sale-a", "cash", "t", 100, [{"id": "cafe", "qty": 2}, {"id": "pan", "qty": 1}], now=now)
        oid = core.create_order(self.db, self.pey, "t", 500, now=now, extra={"lines": [{"id": "cafe", "qty": 3}], "list_cents": 500})["id"]
        core.apply_transactions(self.db, oid, [paid("T1", 500, now), paid("T2", 500, now + 1)])  # the duplicate adds no units
        self.assertEqual(core.day_cut(self.db, now=now + 5)["top"], [{"id": "cafe", "qty": 5}, {"id": "pan", "qty": 1}])


if __name__ == "__main__":
    unittest.main()
