import json
import subprocess
import time
from pathlib import Path
from unittest.mock import patch
from helpers import paid
from test_public_flags import Base

class CashierCertainty(Base):
    def test_failed_check_recovers_to_paid(self):
        self._checking_sequence(True)

    def test_failed_check_recovers_to_pending(self):
        self._checking_sequence(False)

    def _checking_sequence(self, settle):
        from unittest.mock import patch
        from pathlib import Path
        import subprocess
        # Create an order
        code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        self.assertEqual(code, 201)

        # Initialize path and current time
        path = "/api/orders"
        now = int(time.time())
        steps = []

        # Perform GET requests and record responses
        for offset in (1,):
            with patch("reconciliation.now_sec", return_value=now + offset):
                code, body = self.call("GET", path)
                steps.append({"code": code, "body": body})

        # Simulate upstream failure
        self.pey.txs = {order["qr_id"]: [paid("T1", order["amount_cents"], now + 2)] if settle else []}
        self.pey.query_fails = True

        # Perform GET requests with upstream failure
        for offset in range(7, 9):
            with patch("reconciliation.now_sec", return_value=now + offset):
                code, body = self.call("GET", path)
                steps.append({"code": code, "body": body})

        # Simulate successful upstream response
        self.pey.query_fails = False

        # Perform GET requests with successful upstream response
        for offset in range(13, 15):
            with patch("reconciliation.now_sec", return_value=now + offset):
                code, body = self.call("GET", path)
                steps.append({"code": code, "body": body})


        assert steps[0]['code'] == 200
        assert steps[1]['code'] == 200
        assert steps[2]['code'] == 200
        assert steps[3]['code'] == 200
        assert steps[4]['code'] == 200
        assert steps[0]['body'][0]['status'] == 'pending'
        assert steps[3]['body'][0]['status'] == ('paid' if settle else 'pending')
        assert steps[4]['body'][0]['status'] == ('paid' if settle else 'pending')
        assert len(self.pey.queries) == 3
        assert len(self.pey.created) == 1

        self.assertIs(steps[0]['body'][0]['checking'], False)
        for index in (1, 2):
            self.assertIs(steps[index]['body'][0]['checking'], True)
            self.assertFalse(steps[index]['body'][0].get('qr_image'))
            self.assertEqual(steps[index]['body'][0]['status'], 'pending')
        for index in (3, 4):
            self.assertIs(steps[index]['body'][0]['checking'], False)

        # Run the fixture script
        fixture = Path(__file__).resolve().parent / "cashier-response-fixture.mjs"
        result = subprocess.run(
            ["node", str(fixture)],
            input=json.dumps(steps),
            text=True,
            capture_output=True,
            timeout=20
        )

        # Assert the result
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stderr, "")


    def test_known_payment_and_incident_survive_failed_query(self):
        from unittest.mock import patch
        for difference in (0, 1):
            self.pey.query_fails = False
            code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
            now = int(time.time())
            self.pey.txs = {order["qr_id"]: [paid(str(order["id"]), order["amount_cents"] + difference, now)]}

            with patch("reconciliation.now_sec", return_value=now + 1):
                code, body = self.call("GET", "/api/orders")
                self.assertEqual(code, 200)
                self.assertIs(body[0]["checking"], False)
                self.assertFalse(body[0].get("qr_image"))
                if difference == 0:
                    self.assertEqual(body[0]["status"], "paid")
                    self.assertFalse(body[0]["invalid"])
                else:
                    self.assertEqual(body[0]["status"], "pending")
                    self.assertTrue(body[0]["invalid"])

            self.pey.query_fails = True
            with patch("reconciliation.now_sec", return_value=now + 70):
                code, body = self.call("GET", "/api/orders")
            self.assertEqual(code, 200)
            self.assertIs(body[0]["checking"], False)
            self.assertFalse(body[0].get("qr_image"))
            self.assertEqual(body[0]["status"], "paid" if difference == 0 else "pending")
            self.assertEqual(body[0]["invalid"], bool(difference))


    def test_manual_fact_stays_known_during_failed_check(self):
        from unittest.mock import patch
        now = int(time.time())
        order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})[1]
        self.assertEqual(self.call("POST", f"/api/orders/{order['id']}/manual", {"method": "cash"})[0], 200)

        with patch('reconciliation.now_sec', return_value=now + 1):
            response = self.call("GET", "/api/orders")
            self.assertEqual(response[0], 200)
            self.assertEqual(response[1][0]['manual_method'], 'cash')
            self.assertIs(response[1][0]['checking'], False)
            self.assertEqual(response[1][0]['status'], 'pending')
            self.assertFalse(response[1][0].get('qr_image'))
            self.assertFalse(response[1][0]['invalid'])
            self.assertFalse(response[1][0]['late'])
            self.assertFalse(response[1][0]['duplicate'])
            self.assertFalse(response[1][0]['extra'])

        self.pey.query_fails = True

        with patch('reconciliation.now_sec', return_value=now + 7):
            response = self.call("GET", "/api/orders")
            self.assertEqual(response[0], 200)
            self.assertEqual(response[1][0]['manual_method'], 'cash')
            self.assertIs(response[1][0]['checking'], False)
            self.assertEqual(response[1][0]['status'], 'pending')
            self.assertFalse(response[1][0].get('qr_image'))
            self.assertFalse(response[1][0]['invalid'])
            self.assertFalse(response[1][0]['late'])
            self.assertFalse(response[1][0]['duplicate'])
            self.assertFalse(response[1][0]['extra'])

        initial_query_count = len(self.pey.queries)
        with patch('reconciliation.now_sec', return_value=now + 8):
            response = self.call("GET", "/api/orders")
            self.assertEqual(response[0], 200)
            self.assertEqual(response[1][0]['manual_method'], 'cash')
            self.assertIs(response[1][0]['checking'], False)
            self.assertEqual(response[1][0]['status'], 'pending')
            self.assertFalse(response[1][0].get('qr_image'))
            self.assertFalse(response[1][0]['invalid'])
            self.assertFalse(response[1][0]['late'])
            self.assertFalse(response[1][0]['duplicate'])
            self.assertFalse(response[1][0]['extra'])

        response = self.call("GET", "/api/orders")
        self.assertEqual(len(self.pey.queries), initial_query_count)
        self.assertEqual(len(self.pey.created), 1)

    def test_old_listing_cannot_restore_qr_after_failed_check(self):
        now = int(time.time())
        code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        assert code == 201

        with patch("reconciliation.now_sec", return_value=now + 1):
            old = self.call("GET", "/api/orders")[1]
            self.pey.query_fails = True

            with patch("reconciliation.now_sec", return_value=now + 7):
                code, failed = self.call("POST", f"/api/orders/{order['id']}/reconcile")
                assert code == 200
                assert failed["ok"] is False and failed["order"]["checking"] is True

            self.pey.query_fails = False

            with patch("reconciliation.now_sec", return_value=now + 13):
                code, recovered = self.call("POST", f"/api/orders/{order['id']}/reconcile")
                assert code == 200
                assert recovered["ok"] is True and recovered["order"]["checking"] is False

            result = subprocess.run(
                ["node", Path(__file__).parent / "cashier-concurrent-response-fixture.mjs"],
                input=json.dumps({"old": old, "failed": failed, "recovered": recovered}),
                text=True,
                capture_output=True,
                timeout=20,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            assert result.stderr == ""

            assert len(self.pey.created) == 1

    def test_manual_conflict_keeps_bank_confirmation(self):
        now = int(time.time())
        code, order = self.call("POST", "/api/orders", {"concept": "t", "amount": 1})
        assert code == 201

        with patch("reconciliation.now_sec", return_value=now + 1):
            old = self.call("GET", "/api/orders")[1]
            self.pey.txs = {order["qr_id"]: [paid("T1", order["amount_cents"], now + 2)]}

            with patch("reconciliation.now_sec", return_value=now + 7):
                code, conflict = self.call("POST", f"/api/orders/{order['id']}/manual", {"method": "cash"})
                assert code == 409
                assert conflict["order"]["status"] == "paid" and conflict["order"]["ver"] > old[0]["ver"]

            result = subprocess.run(
                ["node", Path(__file__).parent / "cashier-conflict-response-fixture.mjs"],
                input=json.dumps({"old": old, "conflict": {"code": code, "body": conflict}}),
                text=True,
                capture_output=True,
                timeout=20,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            assert result.stderr == ""

            assert len(self.pey.created) == 1
