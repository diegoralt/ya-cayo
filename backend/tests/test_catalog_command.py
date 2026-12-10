"""Catalog changes by AI (plan voice-checkout §7.2): all or nothing, bounded cost, and nothing written without «Guardar»."""
import json
import unittest

from agent import Agent, command_body, max_cost_microusd, validate_changes
from helpers import FakePey, new_db
from router import make_handler
from test_webhook import SECRET

ROWS = [{"name": "Café", "priceCents": 3000}, {"name": "Jugo", "priceCents": 2500}]
TEXT = "súbele el café a veintiocho, ya no vendo jugo y mete té de 20"
GOOD = [{"op": "price", "n": 1, "price": 28}, {"op": "remove", "n": 2}, {"op": "add", "name": "té", "price": 20}]


def answer(changes, doubts=()):
    return json.dumps({"changes": changes, "doubts": list(doubts)})


class Command(unittest.TestCase):
    def test_changes_are_all_or_nothing(self):
        self.assertEqual(validate_changes(answer(GOOD), ROWS, TEXT),
                         ([{"index": 0, "priceCents": 2800}, {"index": 1, "remove": True}, {"name": "Té", "priceCents": 2000}], None))
        for bad in ([], [{"op": "price", "n": 3, "price": 28}], [{"op": "price", "n": True, "price": 28}], [{"op": "price", "n": 1, "price": 0}],
                    [{"op": "price", "n": 1, "price": 1001}], [{"op": "price", "n": 1, "price": 28.005}], [{"op": "price", "n": 1, "price": "28"}],
                    GOOD + [{"op": "remove", "n": 1}], [{"op": "add", "name": "Torta", "price": 20}], [{"op": "add", "name": "Café", "price": 20}],
                    [{"op": "add", "name": "té,", "price": 20}], [GOOD[0], {"op": "borrar todo"}]):
            self.assertIsNone(validate_changes(answer(bad), ROWS, TEXT)[0], bad)
        self.assertIsNone(validate_changes(answer(GOOD), ROWS, "súbele el café a 28, quita jugo y mete algo de 20")[0])  # «te» only inside «mete»
        self.assertEqual(validate_changes(answer(GOOD, ["¿cuál café?"]), ROWS, TEXT), (None, "¿cuál café?"))
        for content in ("no es json", "[]", '{"changes":{}}', '{"changes":[],"doubts":"x"}'):
            self.assertIsNone(validate_changes(content, ROWS, TEXT)[0], content)

    def test_largest_request_fits_the_per_call_cap(self):
        rows = [{"name": "ñ" * 30, "priceCents": 100_000}] * 30
        self.assertLessEqual(max_cost_microusd(command_body("mistralai/mistral-nemo", "ñ" * 300, rows)), 200)

    def test_route_proposes_and_never_writes(self):
        db, sent = new_db(), []

        def send(body, key, timeout):
            sent.append(json.loads(body))
            return 200, json.dumps({"choices": [{"message": {"content": answer(GOOD)}, "finish_reason": "stop"}]}).encode()

        def post(h, body, pin="1234"):
            r = h({"requestContext": {"http": {"method": "POST", "path": "/api/catalog/command", "sourceIp": "203.0.113.7"}},
                   "rawPath": "/api/catalog/command", "headers": {"x-pin": pin}, "body": json.dumps(body)}, None)
            return r["statusCode"], json.loads(r["body"])

        ai = Agent(db, {"model": "m", "daily": 400, "max_call": 200}, lambda: "k", send=send)
        h = make_handler(db, FakePey(), SECRET, "1234", agent=ai)
        ok = {"text": TEXT, "items": ROWS}
        self.assertEqual(post(h, ok, pin="0000")[0], 401)
        for body in ({"text": "x" * 301, "items": ROWS}, {"text": TEXT}, {"text": TEXT, "items": ROWS * 16},
                     {"text": TEXT, "items": [{"name": "a", "priceCents": 1.5}]}):
            self.assertEqual(post(h, body)[0], 400, body)
        self.assertEqual(sent, [])
        status, got = post(h, ok)
        self.assertEqual((status, len(got["changes"])), (200, 3), got)  # «quita» is not a doubt here, unlike in a capture
        self.assertIsNone(db.get("CATALOG"))
        self.assertEqual(post(h, ok)[0], 200)
        self.assertEqual((post(h, ok)[0], len(sent)), (503, 2))  # the daily budget is shared with the capture
        self.assertEqual(post(make_handler(db, FakePey(), SECRET, "1234"), ok)[0], 503)


if __name__ == "__main__":
    unittest.main()
