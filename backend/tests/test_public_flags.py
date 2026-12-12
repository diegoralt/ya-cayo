import json
import time
import unittest
import helpers
from helpers import FakePey, new_db, paid
from router import make_handler
from test_contracts import event
from test_webhook import SECRET

class Base(unittest.TestCase):
    def setUp(self):
        self.pey = FakePey()
        self.h = make_handler(new_db(), self.pey, SECRET, log=lambda m: None)

    def call(self, method, path, body=None, sub="owner"):
        raw = json.dumps(body).encode() if body is not None else None
        r = self.h(event(method, path, {}, raw, sub=sub))
        return r["statusCode"], (json.loads(r["body"]) if r.get("body") else None)

class PublicFlags(Base):
    def test_pending_has_only_allowed_keys_and_false_flags(self):
        # Create order
        status_code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        self.assertEqual(status_code, 201)
        token = order["token"]

        # Read pending state (no payments)
        status_code, data = self.call("GET", "/api/payment/" + token, sub=None)
        self.assertEqual(status_code, 200)

        # Assert exact allowed keys
        allowed_keys = {"paidAtCounter", "holder", "concept", "amountCents", "expiresAt", "status", "expired", "late", "qrImage", "qrString", "invalid", "duplicate", "extra"}
        self.assertEqual(set(data.keys()), allowed_keys)

        # Assert false flags and strict bool types
        self.assertFalse(data["invalid"])
        self.assertFalse(data["duplicate"])
        self.assertFalse(data["extra"])
        self.assertFalse(data["late"])

        self.assertIs(type(data["invalid"]), bool)
        self.assertIs(type(data["duplicate"]), bool)
        self.assertIs(type(data["extra"]), bool)
        self.assertIs(type(data["late"]), bool)

    def test_wrong_amount_sets_invalid_and_stays_pending(self):
        # Create order
        status_code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        self.assertEqual(status_code, 201)
        token = order["token"]
        qr_id = order["qr_id"]

        # Simulate payment with incorrect amount
        self.pey.txs = {qr_id: [paid("T1", order["amount_cents"] + 4, int(time.time()))]}

        # Read state
        status_code, data = self.call("GET", "/api/payment/" + token, sub=None)
        self.assertEqual(status_code, 200)

        # Assert state and flags
        self.assertEqual(data["status"], "pending")
        self.assertTrue(data["invalid"])
        self.assertFalse(data["duplicate"])
        self.assertFalse(data["extra"])
        self.assertFalse(data["late"])

        # Assert strict bool types
        self.assertIs(type(data["invalid"]), bool)
        self.assertIs(type(data["duplicate"]), bool)
        self.assertIs(type(data["extra"]), bool)
        self.assertIs(type(data["late"]), bool)

        # Assert absence of financial/tx data
        self.assertNotIn("transactions", data)
        self.assertNotIn("id", data)
        self.assertNotIn("qr_id", data)

    def test_second_payment_sets_duplicate_but_stays_paid(self):
        # Create order
        status_code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        self.assertEqual(status_code, 201)
        token = order["token"]
        qr_id = order["qr_id"]

        # Simulate two valid payments (duplicates)
        t1 = int(time.time())
        t2 = t1 + 1
        self.pey.txs = {qr_id: [paid("T1", order["amount_cents"], t1), paid("T2", order["amount_cents"], t2)]}

        # Read state
        status_code, data = self.call("GET", "/api/payment/" + token, sub=None)
        self.assertEqual(status_code, 200)

        # Assert state and flags
        self.assertEqual(data["status"], "paid")
        self.assertTrue(data["duplicate"])
        self.assertFalse(data["invalid"])
        self.assertFalse(data["extra"])
        self.assertFalse(data["late"])

        # Assert strict bool types
        self.assertIs(type(data["invalid"]), bool)
        self.assertIs(type(data["duplicate"]), bool)
        self.assertIs(type(data["extra"]), bool)
        self.assertIs(type(data["late"]), bool)

    def test_pending_invalid_late_matrix(self):
        # Create order
        status_code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        self.assertEqual(status_code, 201)
        token = order["token"]
        qr_id = order["qr_id"]

        now = int(time.time())
        amount = order["amount_cents"]

        # Scenario: Pending, Invalid, Late
        # Tx1: Invalid amount, now
        # Tx2: Correct amount, now + 500 (Late)
        # No duplicate.

        self.pey.txs = {
            qr_id: [
                paid("Inv", amount + 1, now),
                paid("Late", amount, now + 500)
            ]
        }

        status_code, data = self.call("GET", "/api/payment/" + token, sub=None)
        self.assertEqual(status_code, 200)

        self.assertEqual(data["status"], "pending")
        self.assertTrue(data["invalid"])
        self.assertTrue(data["late"])
        self.assertFalse(data["duplicate"])
        self.assertFalse(data["extra"])

        self.assertIs(type(data["invalid"]), bool)
        self.assertIs(type(data["duplicate"]), bool)
        self.assertIs(type(data["extra"]), bool)
        self.assertIs(type(data["late"]), bool)

    def test_manual_extra_keeps_pending(self):
        order_data = self.call('POST', '/api/orders', body={'concept': 't', 'amount': 1})[1]
        self.call('POST', f'/api/orders/{order_data["id"]}/manual', body={'method': 'cash'})
        self.pey.txs = {order_data['qr_id']: [paid('extra', order_data['amount_cents'], int(time.time()))]}
        response = self.call('GET', '/api/payment/' + order_data['token'], sub=None)
        self.assertEqual(response[0], 200)
        self.assertEqual(response[1]['status'], 'pending')
        self.assertTrue(response[1]['paidAtCounter'])
        self.assertTrue(response[1]['extra'])
        self.assertFalse(response[1]['invalid'])
        self.assertFalse(response[1]['late'])
        self.assertFalse(response[1]['duplicate'])
        self.assertEqual(set(response[1].keys()), {'paidAtCounter', 'holder', 'concept', 'amountCents', 'expiresAt', 'status', 'expired', 'late', 'qrImage', 'qrString', 'invalid', 'duplicate', 'extra'})
        self.assertIs(type(response[1]["invalid"]), bool)
        self.assertIs(type(response[1]["duplicate"]), bool)
        self.assertIs(type(response[1]["extra"]), bool)
        self.assertIs(type(response[1]["late"]), bool)

    def test_delivered_duplicate_keeps_confirmed(self):
        now = int(time.time())
        order_data = self.call('POST', '/api/orders', body={'concept': 't', 'amount': 1})[1]
        self.pey.txs = {order_data['qr_id']: [paid('T1', order_data['amount_cents'], int(time.time())), paid('T2', order_data['amount_cents'], int(time.time()) + 1)]}
        response = self.call('GET', '/api/payment/' + order_data['token'], sub=None)
        self.assertEqual(response[0], 200)
        self.assertEqual(response[1]['status'], 'paid')
        self.call('POST', f'/api/orders/{order_data["id"]}/deliver', body={})
        response = self.call('GET', '/api/payment/' + order_data['token'], sub=None)
        self.assertEqual(response[0], 200)
        self.assertEqual(response[1]['status'], 'delivered')
        self.assertTrue(response[1]['duplicate'])
        self.assertFalse(response[1]['invalid'])
        self.assertFalse(response[1]['late'])
        self.assertFalse(response[1]['extra'])
        self.assertEqual(set(response[1].keys()), {'paidAtCounter', 'holder', 'concept', 'amountCents', 'expiresAt', 'status', 'expired', 'late', 'qrImage', 'qrString', 'invalid', 'duplicate', 'extra'})
        self.assertIs(type(response[1]["invalid"]), bool)
        self.assertIs(type(response[1]["duplicate"]), bool)
        self.assertIs(type(response[1]["extra"]), bool)
        self.assertIs(type(response[1]["late"]), bool)

    def test_paid_preserves_all_incidents(self):
        code201, o = self.call('POST', '/api/orders', {'concept': 't', 'amount': 1})
        a = o['amount_cents']
        now = int(time.time())
        self.pey.txs = {o['qr_id']: [paid('valid', a, now), paid('invalid', a + 1, now + 1), paid('late', a, o['expires_at'] + 1), paid('duplicate', a, now + 2)]}
        code200, data = self.call('GET', '/api/payment/' + o['token'], sub=None)
        assert data['status'] == 'paid'
        assert data['invalid']
        assert data['late']
        assert data['duplicate']
        assert not data['extra']
        assert set(data.keys()) == {'paidAtCounter', 'holder', 'concept', 'amountCents', 'expiresAt', 'status', 'expired', 'late', 'qrImage', 'qrString', 'invalid', 'duplicate', 'extra'}
        assert type(data['invalid']) is bool
        assert type(data['late']) is bool
        assert type(data['duplicate']) is bool
