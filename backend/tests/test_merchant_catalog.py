"""The merchant's own catalog (plan docs/changes/2026-12-08-voice-checkout, H1)."""
import json
import unittest

from agent import max_cost_microusd, request_body
from catalog import CATALOG, MAX_NAME, MAX_PRODUCTS, clean_catalog, load_catalog, propose_by_rules, save_catalog
from helpers import FakePey, new_db
from router import make_handler
from test_contracts import event
from test_webhook import SECRET


def rows(*names):
    return [{"name": n, "priceCents": 1000} for n in names]


class MerchantCatalog(unittest.TestCase):
    def setUp(self):
        self.db, self.pey = new_db(), FakePey()
        self.h = make_handler(self.db, self.pey, SECRET, charge_mode="live", log=lambda m: None)

    def call(self, method, path, body=None, sub="owner"):
        r = self.h(event(method, path, {}, None if body is None else json.dumps(body).encode(), sub=sub))
        return r["statusCode"], json.loads(r["body"] or "null")

    def test_save_charge_and_version_conflict(self):
        self.assertEqual(self.call("GET", "/api/catalog")[1]["version"], 0)
        self.assertEqual(self.call("GET", "/api/catalog")[1]["holder"], "[titular por declarar]")  # A07: the cashier sees the same name as the payer
        new = [{"id": "cafe", "name": "Café", "priceCents": 3500}, {"name": "Taco  al pastor", "priceCents": 1200}]
        self.assertEqual(self.call("PUT", "/api/catalog", {"version": 0, "items": new}, sub="")[0], 401)
        self.assertEqual(self.call("PUT", "/api/catalog", {"version": 0, "items": new}), (200, {"version": 1}))
        self.assertEqual(self.call("PUT", "/api/catalog", {"version": 0, "items": new})[0], 409)  # stale editor
        version, items = load_catalog(self.db)
        self.assertEqual([(i["name"], i["priceCents"]) for i in items], [("Café", 3500), ("Taco al pastor", 1200)])
        self.assertEqual((items[0]["id"], items[0]["plural"]), ("cafe", "Cafés"))
        self.assertFalse(save_catalog(self.db, 0, []))  # the write itself is conditional too
        code, o = self.call("POST", "/api/orders", {"lines": [{"id": items[1]["id"], "qty": 2}], "catalogVersion": 1, "attempt": "venta-0001"})
        self.assertEqual((code, o["amount_cents"], o["concept"]), (201, 2400, "2 taco al pastor"))
        self.assertEqual(self.call("POST", "/api/orders", {"lines": [{"id": "pan", "qty": 1}], "catalogVersion": 1, "attempt": "venta-0002"})[0], 400)
        p = self.call("POST", "/api/agent", {"text": "tres tacos al pastor"})[1]
        self.assertEqual((p["lines"][0]["qty"], p["listCents"], p["incomplete"]), (3, 3600, False))

    def test_limits(self):
        for bad in (None, [], rows(*[f"p{i}" for i in range(MAX_PRODUCTS + 1)]), rows("x" * (MAX_NAME + 1)), rows("a, b"),
                    rows("Café", "cafe"), rows("..."), [{"name": "a", "priceCents": 0}], [{"name": "a", "priceCents": 1.5}],
                    [{"name": "a", "priceCents": 100_001}], [None]):
            self.assertIsNone(clean_catalog(bad, CATALOG)[0], bad)
        twice = [{"id": "cafe", "name": "a", "priceCents": 1}, {"id": "cafe", "name": "b", "priceCents": 1}]
        self.assertEqual(len({r["id"] for r in clean_catalog(twice, CATALOG)[0]}), 2)

    def test_rules_follow_the_names(self):
        save_catalog(self.db, 0, clean_catalog(
            [{"id": "cafe", "name": "Café", "priceCents": 3000}, *rows("Café frío", "Torta de jamón y queso", "Agua 1/2 (L.)")], CATALOG)[0])
        items = load_catalog(self.db)[1]
        by_name = {i["name"]: i["id"] for i in items}
        for text, want in (("un café frío", {"Café frío": 1}), ("un café y dos cafés fríos", {"Café": 1, "Café frío": 2}),
                           ("dos tortas de jamón y queso y un café", {"Torta de jamón y queso": 2, "Café": 1}),
                           ("un agua 1/2 (l.)", {"Agua 1/2 (L.)": 1})):
            p = propose_by_rules(text, items)
            self.assertEqual((p["lines"], p["incomplete"]),
                             ([{"id": by_name[n], "qty": q} for n, q in sorted(want.items(), key=lambda x: list(by_name).index(x[0]))], False), text)

    def test_largest_catalog_still_fits_the_ai_cap(self):
        full = [{"id": "p" + "f" * 6, "name": "ñ" * MAX_NAME} for _ in range(MAX_PRODUCTS)]
        self.assertLessEqual(max_cost_microusd(request_body("mistralai/mistral-nemo", "\x01" * 300, full)), 200)


if __name__ == "__main__":
    unittest.main()
