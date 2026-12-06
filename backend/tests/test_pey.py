"""pey client with a fake urlopen: request shape, pagination, normalization and errors without the body."""
import io
import json
import unittest
import urllib.error

from pey import PeyClient, PeyError, cents, normalize_tx


class Fake:
    def __init__(self, *responses):
        self.responses, self.reqs = list(responses), []

    def __call__(self, req, timeout):
        self.reqs.append((req, timeout))
        r = self.responses.pop(0)
        if isinstance(r, Exception):
            raise r
        return io.BytesIO(json.dumps(r).encode())


class Pey(unittest.TestCase):
    def test_create_qr_request(self):
        f = Fake({"id": 7, "qrString": "s", "qrImage": "i"})
        r = PeyClient("k", urlopen=f).create_qr(amount_cents=150, concept="c", expiration=360, num_ref="1", metadata={"awsAttempt": "1.x"})
        req, timeout = f.reqs[0]
        self.assertEqual((r["id"], req.full_url, req.get_method(), timeout), (7, "https://api.pey.mx/codi/qr", "POST", 15))
        self.assertEqual(json.loads(req.data), {"amount": 1.5, "concept": "c", "expiration": 360, "numRef": "1",
                                                "metadata": {"awsAttempt": "1.x"}, "generateImage": True})
        self.assertEqual(req.get_header("Authorization"), "Bearer k")

    def test_pagination_and_normalization(self):
        f = Fake({"items": [{"id": 1, "status": "PAID", "amount": 0.1, "currency": "MXN", "datePaid": "2026-11-18T12:00:00Z"}], "nextToken": "a/b"},
                 {"items": [{"transactionId": "T2", "status": "PAID", "amount": "1.005", "currency": "MXN", "datePaid": 1700000000}], "nextToken": None})
        txs = PeyClient("k", urlopen=f).list_qr_transactions("QR 1")
        self.assertEqual(txs, [{"id": "1", "status": "PAID", "amountCents": 10, "currency": "MXN", "datePaid": 1795003200},
                               {"id": "T2", "status": "PAID", "amountCents": 101, "currency": "MXN", "datePaid": 1700000000}])
        self.assertEqual(f.reqs[1][0].full_url, "https://api.pey.mx/transaction/codi/qr/QR%201?nextToken=a%2Fb")

    def test_errors_never_carry_the_body(self):
        err = urllib.error.HTTPError("u", 500, "x", {}, io.BytesIO(b"internal-secret"))
        with self.assertRaises(PeyError) as e:
            PeyClient("k", urlopen=Fake(err)).list_qr_transactions("Q")
        self.assertEqual(str(e.exception), "pey 500")
        with self.assertRaises(PeyError) as e:
            PeyClient("k", urlopen=Fake(TimeoutError("timed out"))).list_qr_transactions("Q")
        self.assertEqual(str(e.exception), "pey timeout")

    def test_pagination_total_deadline(self):
        endless = Fake(*[{"items": [], "nextToken": "n"}] * 50)
        with self.assertRaises(PeyError):
            PeyClient("k", urlopen=endless, timeouts={"pagination": 0}).list_qr_transactions("Q")

    def test_cents_are_exact(self):
        self.assertEqual([cents(x) for x in (0.01, 0.1 + 0.2, "50", 19.99)], [1, 30, 5000, 1999])
        self.assertEqual(normalize_tx({"id": "a", "amount": 1})["datePaid"], None)


if __name__ == "__main__":
    unittest.main()
