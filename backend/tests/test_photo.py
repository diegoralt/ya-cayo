"""Menu photo (plan voice-checkout §5): bounded body and image, own budget, and nothing written without «Guardar»."""
import base64
import json
import unittest

import agent
from agent import Agent, jpeg_size, validate_menu
from helpers import claims, FakePey, new_db
from router import make_handler
from test_webhook import SECRET


def jpeg(w, h, extra=0):
    app0 = b"\xff\xe0\x00\x04ab"
    sof = b"\xff\xc0\x00\x0b\x08" + h.to_bytes(2, "big") + w.to_bytes(2, "big") + b"\x01\x01\x11\x00"
    return b"\xff\xd8" + app0 + sof + b"\0" * extra + b"\xff\xd9"


def answer(content):
    return 200, json.dumps({"choices": [{"message": {"content": content}, "finish_reason": "stop"}],
                            "usage": {"prompt_tokens": 2500, "completion_tokens": 90, "cost": 0.000286}}).encode()


GOOD = answer(json.dumps({"items": [{"name": "Café ☕", "price": 28}, {"name": "cafe", "price": 1}, {"name": "Té, verde", "price": None},
                                    {"name": "Torta", "price": 5000}, {"name": "☕", "price": 3}, "x"]}))


class Photo(unittest.TestCase):
    def setUp(self):
        self.db, self.sent, self.logs, self.reply = new_db(), [], [], GOOD

    def handler(self, key="k"):
        def send(body, k, timeout):
            self.sent.append((json.loads(body), timeout))
            return self.reply
        ai = Agent(self.db, {"model": "m", "daily": 1, "max_call": 1}, lambda: key, log=self.logs.append, send=send)
        return make_handler(self.db, FakePey(), SECRET, agent=ai)

    def post(self, data, sub="owner", h=None, path="/api/catalog/photo"):
        r = (h or self.handler())({"requestContext": {"http": {"method": "POST", "path": path, "sourceIp": "203.0.113.7"}, **claims(sub)},
                                   "rawPath": path, "headers": {}, "isBase64Encoded": True,
                                   "body": base64.b64encode(data).decode()}, None)
        return r["statusCode"], json.loads(r["body"] or "{}")

    def test_proposes_without_writing_the_catalog(self):
        status, body = self.post(jpeg(1600, 1200, 100_000))  # over the 64 KB of every other route
        self.assertEqual(status, 200, body)
        self.assertEqual(body["items"], [{"name": "Café", "priceCents": 2800}, {"name": "Té verde", "priceCents": None},
                                         {"name": "Torta", "priceCents": None}])
        self.assertIsNone(self.db.get("CATALOG"))
        sent, timeout = self.sent[0]
        self.assertEqual((sent["model"], sent["provider"]["max_price"]), (agent.PHOTO_MODEL, {"prompt": 0.1, "completion": 0.4}))
        self.assertTrue(sent["messages"][1]["content"][1]["image_url"]["url"].startswith("data:image/jpeg;base64,/9j/"))
        self.assertLessEqual(timeout, 18)
        self.assertEqual(int(self.db.get("LIMIT#photo:spend")["value"]), 3000)
        self.assertEqual(self.logs, ["agent: photo:spend prompt_tokens=2500 completion_tokens=90 cost=0.000286"])

    def test_rejects_before_paying(self):
        for data, status in ((jpeg(1601, 100), 400), (jpeg(100, 1601), 400), (jpeg(0, 100), 400), (b"\x89PNG\r\n\x1a\n" + b"0" * 40, 400),
                             (jpeg(10, 10)[:12], 400), (b"\xff\xd8\xff\xda\x00\x02", 400), (jpeg(10, 10, 480 * 1024), 413)):
            self.assertEqual(self.post(data)[0], status, data[:8])
        self.assertEqual(self.post(jpeg(10, 10), sub="")[0], 401)
        self.assertEqual(self.post(jpeg(10, 10, 100_000), path="/api/agent")[0], 413)
        self.assertEqual((self.sent, jpeg_size(jpeg(640, 480))), ([], (640, 480)))

    def test_no_key_bad_answer_and_spent_budget(self):
        self.assertEqual(self.post(jpeg(10, 10), h=self.handler(key=None))[0], 503)
        h = self.handler()
        for self.reply in (answer("no es json"), answer('{"items":{}}'), answer("[]"), (500, b"secreto")):
            self.assertEqual(self.post(jpeg(10, 10), h=h)[0], 503)
        self.assertNotIn("secreto", " ".join(self.logs))
        self.reply = GOOD
        calls = len(self.sent)
        statuses = [self.post(jpeg(10, 10), h=h)[0] for _ in range(35)]
        self.assertEqual(statuses[-1], 503)
        self.assertEqual(len(self.sent), agent.PHOTO_DAILY // agent.PHOTO_RESERVE)
        self.assertGreater(len(self.sent), calls)
        self.assertEqual(validate_menu('{"items":[{"name":"Pan","price":0}]}'), [{"name": "Pan", "priceCents": None}])


if __name__ == "__main__":
    unittest.main()
