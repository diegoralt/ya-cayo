"""One test per guarantee of plan H2 (docs/changes/2026-12-01-wordpress-bounty/plan.md), on DynamoDB Local.
Races are forced deterministically (once_before_tx / pey hooks); thread bursts add a second, non-deterministic check."""
import json
import threading
import unittest

from botocore.exceptions import ClientError

import core
from core import (adjust, apply_transactions, count_deliveries, count_failure, create_order, deliver, get_order,
                  is_event_processed, order_view, refund_attempt, release, reserve, reserve_spend)
from helpers import FakePey, LostResponse, new_db, once_before_tx, paid
from reconciliation import handle_webhook, reconcile_on_read, sweep
from router import make_handler
from test_webhook import SECRET, signed

NOW = 1_800_000_000


def burst(n, fn):
    out, ts = [None] * n, []
    for i in range(n):
        ts.append(threading.Thread(target=lambda i=i: out.__setitem__(i, fn(i))))
    for t in ts:
        t.start()
    for t in ts:
        t.join()
    return out


class Guarantees(unittest.TestCase):
    def setUp(self):
        self.db = new_db()

    def order(self, pey=None, attempt=None, now=NOW, max_live=core.MAX_LIVE, amount=100):
        return create_order(self.db, pey or FakePey(), "t", amount, now=now, attempt=attempt, max_live=max_live)

    # pago doble → un válido y un duplicado
    def test_double_payment_one_valid_one_duplicate(self):
        r = self.order()
        a, b = paid("T1", 100, NOW + 2), paid("T2", 100, NOW + 3)
        once_before_tx(self.db, lambda: apply_transactions(self.db, r["id"], [b]))  # rival pays between our read and write
        apply_transactions(self.db, r["id"], [a])
        v = order_view(self.db, r["id"])
        self.assertEqual(v["status"], "paid")
        self.assertEqual(sorted(t["classification"] for t in v["transactions"]), ["duplicate", "valid"])
        self.assertEqual([t["transaction_id"] for t in v["transactions"] if t["classification"] == "valid"], ["T2"])
        apply_transactions(self.db, r["id"], [a, b])  # replays add nothing
        self.assertEqual(len(order_view(self.db, r["id"])["transactions"]), 2)

    def test_payment_classification_late_invalid(self):
        r = self.order()
        apply_transactions(self.db, r["id"], [paid("L", 100, NOW + 361), paid("I", 99, NOW + 1), paid("C", 100, NOW + 1, "USD")])
        v = order_view(self.db, r["id"])
        self.assertEqual(v["status"], "pending")
        self.assertEqual({t["transaction_id"]: t["classification"] for t in v["transactions"]}, {"L": "late", "I": "invalid", "C": "invalid"})

    # rollback base (voice-checkout H0): collected at the counter, then the QR is paid → «extra», never paid
    def test_payment_after_manual_collection_is_extra(self):
        r = self.order()
        self.db.update("ORDER", "SET manual_method = :m", sk=core.order_sk(r["id"]), m="cash")
        apply_transactions(self.db, r["id"], [paid("X", 100, NOW + 2)])
        v = order_view(self.db, r["id"])
        self.assertEqual((v["status"], [t["classification"] for t in v["transactions"]]), ("pending", ["extra"]))
        self.assertFalse(deliver(self.db, r["id"])["ok"])
        h = make_handler(self.db, FakePey(), SECRET, "1234", log=lambda m: None)
        body = json.loads(h({"requestContext": {"http": {"method": "GET", "path": f"/api/payment/{v['token']}", "sourceIp": "x"}}})["body"])
        self.assertEqual((body["paidAtCounter"], body["qrImage"], body["qrString"]), (True, None, None))

    def test_concurrent_delivery_exactly_one(self):
        r = self.order()
        apply_transactions(self.db, r["id"], [paid("T1", 100, NOW + 2)])
        self.assertFalse(deliver(self.db, 999)["ok"])
        self.assertEqual(sum(x["ok"] for x in burst(3, lambda _: deliver(self.db, r["id"]))), 1)
        self.assertEqual(count_deliveries(self.db, r["id"]), 1)
        self.assertEqual(get_order(self.db, r["id"])["status"], "delivered")

    def test_unpaid_order_is_not_delivered(self):
        r = self.order()
        self.assertFalse(deliver(self.db, r["id"])["ok"])
        self.assertEqual(count_deliveries(self.db, r["id"]), 0)

    # mismo intento en dos instancias → una orden/QR
    def test_same_attempt_two_instances_one_order_and_qr(self):
        seen = []
        pey = FakePey(on_create=lambda kw: seen.append(self.order(FakePey(), attempt="attempt-1")))  # 2nd instance mid-creation
        r = self.order(pey, attempt="attempt-1")
        self.assertEqual(seen, [{"id": r["id"], "creating": True}])
        again = self.order(FakePey(), attempt="attempt-1")
        self.assertEqual((again["id"], again["qr"]["id"], again["reused"]), (r["id"], r["qr"]["id"], True))
        self.assertEqual(len(pey.created), 1)
        md = pey.created[0]["metadata"]
        self.assertEqual(list(md), ["awsAttempt"])  # never `attempt` (Vercel's field), never the client's key
        self.assertNotEqual(md["awsAttempt"], "attempt-1")
        self.assertEqual(pey.created[0]["num_ref"], str(r["id"]))

    def test_same_attempt_burst_one_order(self):
        rs = burst(4, lambda _: self.order(attempt="attempt-burst"))
        self.assertEqual(len({x["id"] for x in rs}), 1)
        self.assertEqual(len({x["qr"]["id"] for x in rs if "qr" in x}), 1)

    def test_pey_failure_leaves_no_order_guard_or_slot(self):
        with self.assertRaises(RuntimeError):
            self.order(FakePey(create_fails=True), attempt="attempt-fail")
        for _ in range(3):
            self.assertIn("qr", self.order())  # the slot was released: three live still fit
        self.assertEqual(self.order(attempt="attempt-fail"), {"full": True})  # the attempt is new again, and quota applies

    # QR adelantado y creador recuperado
    def test_qr_ahead_webhook_adopts_and_creator_reuses(self):
        pey = FakePey()

        def webhook_first(kw):  # pey's event arrives before the creator saves qr_id
            self.assertEqual(handle_webhook(self.db, FakePey(), SECRET, *signed("msg_ahead", {
                "type": "codi.qr.payment_received", "data": {"codiQrId": pey.last_id, "metadata": {"externalMetadata": kw["metadata"]}}})), 200)
        pey.on_create = webhook_first
        r = self.order(pey)
        self.assertEqual((r["qr"]["id"], r.get("reused")), (pey.last_id, True))
        self.assertTrue(is_event_processed(self.db, "msg_ahead"))

    def test_stuck_creator_is_taken_over_and_old_qr_payment_is_invalid(self):
        cut = FakePey(on_create=lambda kw: (_ for _ in ()).throw(SystemExit("cut")))  # process dies after pey accepted
        with self.assertRaises(SystemExit):
            self.order(cut, attempt="attempt-cut")
        o = get_order(self.db, 1)
        self.assertEqual(self.order(attempt="attempt-cut", now=NOW + 10), {"id": 1, "creating": True})  # not stuck yet
        pey = FakePey()
        r = self.order(pey, attempt="attempt-cut", now=NOW + core.CREATING_TIMEOUT_S)
        self.assertEqual((r["id"], r["qr"]["id"]), (1, pey.last_id))
        # the dead creator's QR is paid anyway: recorded as invalid, never delivered
        code = handle_webhook(self.db, FakePey(), SECRET, *signed("msg_old", {"type": "codi.qr.payment_received", "data": {
            "codiQrId": "QR-old", "transactionId": "T-old", "amount": 1, "metadata": {"awsAttempt": o["aws_attempt"]}}}))
        self.assertEqual(code, 200)
        v = order_view(self.db, 1)
        self.assertEqual((v["status"], v["transactions"][0]["classification"]), ("pending", "invalid"))
        self.assertFalse(deliver(self.db, 1)["ok"])

    def test_old_creator_cannot_save_over_a_takeover(self):
        # A is slow inside pey; meanwhile B takes the attempt over (A looked stuck). A's late QR must not win.
        take = lambda kw: core._claim(self.db, "t", 100, 360, NOW + core.CREATING_TIMEOUT_S, "attempt-slow", core.MAX_LIVE)  # noqa: E731
        r = self.order(FakePey(on_create=take), attempt="attempt-slow")
        self.assertEqual(r, {"id": 1, "creating": True})
        self.assertIsNone(get_order(self.db, 1).get("qr_id"))

    def test_order_item_stays_small_with_a_real_size_qr_image(self):
        # Provisioned 10 RCU/10 WCU are billed per KB of the whole item: the PNG must live outside the order.
        big = "A" * 4_704  # largest real pey qrImage seen (base64, 10 real QRs: 4,460–4,704 bytes)
        pey = FakePey()
        pey.create_qr = lambda **kw: {"id": "QR-big", "qrString": "x" * 496, "qrImage": big}
        r = self.order(pey)
        self.assertEqual(r["qr"]["qrImage"], big)
        self.assertEqual(self.order(FakePey(), attempt=get_order(self.db, r["id"])["attempt"])["qr"]["qrImage"], big)  # reused
        apply_transactions(self.db, r["id"], [paid("T1", 100, NOW + 2), paid("T2", 100, NOW + 3)])
        deliver(self.db, r["id"])
        item = self.db.get("ORDER", core.order_sk(r["id"]))
        self.assertLess(len(json.dumps(item, default=str)), 4096)  # one strong read = 1 RCU (reads are the hot path)
        self.assertNotIn("qr_image", order_view(self.db, r["id"]))
        self.assertEqual(order_view(self.db, r["id"], with_image=True)["qr_image"], big)

    def test_slot_release_clash_with_a_transaction_does_not_fail_the_payment(self):
        r = self.order()
        real_update = self.db.update

        def clash(pk, *a, **kw):
            if pk.startswith("SLOT#"):  # real DynamoDB: a plain write on an item inside an in-flight transaction
                raise ClientError({"Error": {"Code": "TransactionConflictException"}}, "UpdateItem")
            return real_update(pk, *a, **kw)
        self.db.update = clash
        self.assertEqual(apply_transactions(self.db, r["id"], [paid("T1", 100, NOW + 2)])["added"][0]["classification"], "valid")
        self.assertEqual(get_order(self.db, r["id"])["status"], "paid")

    # cuatro intentos → máx. tres vivos
    def test_four_attempts_at_most_three_live(self):
        rs = [self.order(attempt=f"attempt-{i}") for i in range(4)]
        self.assertEqual([("full" in x) for x in rs], [False, False, False, True])
        self.assertIn("qr", self.order(attempt="attempt-0"))  # an attempt already live is exempt
        self.assertIn("qr", self.order(attempt="attempt-new", now=NOW + 361))  # expired slots are reusable

    def test_four_attempts_burst_at_most_three_live(self):
        rs = burst(4, lambda i: self.order(attempt=f"attempt-b{i}"))
        self.assertEqual(sum("full" in x for x in rs), 1)

    def test_slot_with_expiry_equal_to_now_is_still_occupied(self):
        for i in range(3):
            self.order(attempt=f"attempt-{i}")
        self.assertEqual(self.order(attempt="attempt-x", now=NOW + 360), {"full": True})
        self.assertIn("qr", self.order(attempt="attempt-y", now=NOW + 361))

    def test_paid_order_frees_its_slot(self):
        rs = [self.order(attempt=f"attempt-{i}") for i in range(3)]
        apply_transactions(self.db, rs[0]["id"], [paid("T1", 100, NOW + 2)])
        self.assertIn("qr", self.order(attempt="attempt-4"))

    # evento recibido-pero-no-procesado se reintenta y solo se marca procesado tras todos sus efectos
    def test_received_unprocessed_event_is_retried(self):
        r = self.order()
        ev = {"type": "codi.qr.payment_received", "data": {"codiQrId": r["qr"]["id"]}}
        self.assertEqual(handle_webhook(self.db, FakePey(query_fails=True), SECRET, *signed("msg_1", ev)), 503)
        self.assertFalse(is_event_processed(self.db, "msg_1"))
        self.assertEqual(get_order(self.db, r["id"])["status"], "pending")
        self.assertIsNotNone(self.db.get(f"PENDREC#{r['id']}"))  # durable trace of pending work
        ok = FakePey([paid("T1", 100, NOW + 2)])
        self.assertEqual(handle_webhook(self.db, ok, SECRET, *signed("msg_1", ev)), 200)
        self.assertTrue(is_event_processed(self.db, "msg_1"))
        self.assertEqual(get_order(self.db, r["id"])["status"], "paid")
        self.assertIsNone(self.db.get(f"PENDREC#{r['id']}"))
        self.assertEqual(handle_webhook(self.db, ok, SECRET, *signed("msg_1", ev)), 200)
        self.assertEqual(len(ok.queries), 1)  # processed: the resend does not query pey again

    # respuesta incierta de DynamoDB
    def test_uncertain_dynamodb_response_never_duplicates(self):
        r = self.order()
        real = self.db.c
        self.db.c = LostResponse(real, "transact_write_items")
        with self.assertRaises(ConnectionError):
            apply_transactions(self.db, r["id"], [paid("T1", 100, NOW + 2)])
        apply_transactions(self.db, r["id"], [paid("T1", 100, NOW + 2)])  # retry after the lost response
        self.assertEqual(len(order_view(self.db, r["id"])["transactions"]), 1)
        self.db.c = LostResponse(real, "transact_write_items")
        with self.assertRaises(ConnectionError):
            deliver(self.db, r["id"])
        self.assertFalse(deliver(self.db, r["id"])["ok"])
        self.assertEqual(count_deliveries(self.db, r["id"]), 1)
        self.db.c = LostResponse(real, "update_item")
        with self.assertRaises(ConnectionError):
            reserve_spend(self.db, "spend", 30, 100, 86_400, now=NOW, rid="r1")
        self.assertTrue(reserve_spend(self.db, "spend", 30, 100, 86_400, now=NOW, rid="r1"))
        self.assertEqual(int(self.db.get("LIMIT#spend")["value"]), 30)

    def test_uncertain_create_retry_returns_same_order(self):
        self.db.c = LostResponse(self.db.c, "transact_write_items")
        with self.assertRaises(ConnectionError):
            self.order(attempt="attempt-lost")  # the claim landed, its answer did not
        pey = FakePey()
        r = self.order(pey, attempt="attempt-lost", now=NOW + core.CREATING_TIMEOUT_S)
        self.assertEqual((r["id"], r["qr"]["id"]), (1, pey.last_id))

    # liberar con dueño viejo no libera la reserva nueva
    def test_stale_owner_cannot_release_new_lease(self):
        old = reserve(self.db, "recon:1", 30, now=NOW)
        self.assertIsNone(reserve(self.db, "recon:1", 30, now=NOW + 29))
        new = reserve(self.db, "recon:1", 30, now=NOW + 30)  # expiry == now: free again
        self.assertTrue(new)
        self.assertFalse(release(self.db, "recon:1", old))
        self.assertFalse(adjust(self.db, "recon:1", old, NOW + 999))
        self.assertIsNone(reserve(self.db, "recon:1", 30, now=NOW + 31))
        self.assertTrue(release(self.db, "recon:1", new))
        self.assertTrue(reserve(self.db, "recon:1", 30, now=NOW + 31))

    # ventanas PIN/presupuesto con TTL aún presente
    def test_pin_and_budget_windows_expire_while_item_still_present(self):
        self.assertEqual(count_failure(self.db, "1.2.3.4", 60, now=NOW), (1, NOW + 60))
        self.assertEqual(count_failure(self.db, "1.2.3.4", 60, now=NOW + 59)[0], 2)
        self.assertGreater(int(self.db.get("LIMIT#pin:1.2.3.4")["ttl"]), NOW + 60)  # TTL has not deleted it
        self.assertEqual(count_failure(self.db, "1.2.3.4", 60, now=NOW + 60), (1, NOW + 120))  # business clock resets
        self.assertTrue(reserve_spend(self.db, "spend", 100, 100, 3600, now=NOW))
        self.assertFalse(reserve_spend(self.db, "spend", 1, 100, 3600, now=NOW + 3599))
        self.assertTrue(reserve_spend(self.db, "spend", 100, 100, 3600, now=NOW + 3600))
        for bad in (0, -1, 101, 1.5, True):
            self.assertFalse(reserve_spend(self.db, "spend2", bad, 100, 3600, now=NOW))

    # un evento con metadata.attempt (de Vercel) no tiene efecto en AWS
    def test_vercel_attempt_event_has_no_effect(self):
        pey = FakePey(on_create=lambda kw: (_ for _ in ()).throw(SystemExit("cut")))
        with self.assertRaises(SystemExit):
            self.order(pey, attempt="attempt-shared")  # an AWS order still creating: the easiest one to hijack
        o = get_order(self.db, 1)
        for md in ({"attempt": "attempt-shared"}, {"externalMetadata": {"attempt": o["aws_attempt"]}}, {"attempt": o["aws_attempt"]},
                   '{"attempt": "attempt-shared"}', {"awsAttempt": "1.forged"}, {"awsAttempt": "x"}):
            code = handle_webhook(self.db, FakePey([paid("T1", 100, NOW + 2)]), SECRET, *signed(f"msg_{md!s:.20}", {
                "type": "codi.qr.payment_received", "data": {"codiQrId": "QR-vercel", "transactionId": "T1", "amount": 1, "metadata": md}}))
            self.assertEqual(code, 200)
        after = get_order(self.db, 1)
        self.assertEqual((after.get("qr_id"), after["txs"], after["ver"]), (None, [], o["ver"]))
        self.assertIsNone(self.db.get("QR#QR-vercel"))

    # el barrido programado confirma un pago sin lectura y respeta su tope
    def test_sweep_confirms_without_reads_and_respects_cap(self):
        rs = [self.order(attempt=f"attempt-{i}") for i in range(3)]
        pey = FakePey({x["qr"]["id"]: [paid(f"T{i}", 100, NOW + 2)] for i, x in enumerate(rs)})
        sweep(self.db, pey, now=NOW + 10, cap=2)
        self.assertEqual(sorted(get_order(self.db, x["id"])["status"] for x in rs), ["paid", "paid", "pending"])
        self.assertEqual(len(pey.queries), 2)
        sweep(self.db, pey, now=NOW + 10, cap=2)  # the two leased ones are skipped until their interval
        self.assertEqual([get_order(self.db, x["id"])["status"] for x in rs], ["paid"] * 3)
        sweep(self.db, pey, now=NOW + 360 + 1801)  # outside the 30 min window: nothing is queried
        self.assertEqual(len(pey.queries), 3)

    # con más órdenes en la ventana que el tope, las corridas rotan: ninguna se queda sin consultar
    def test_sweep_does_not_starve_an_older_pending_order(self):
        old = self.order(attempt="attempt-old", max_live=None)
        newer = [self.order(attempt=f"attempt-n{i}", now=NOW + 1, max_live=None) for i in range(5)]
        pey = FakePey({old["qr"]["id"]: [paid("T-old", 100, NOW + 2)],
                       **{x["qr"]["id"]: [paid(f"T{i}", 100, NOW + 3)] for i, x in enumerate(newer)}})
        for x in newer:  # already confirmed locally (as by the cashier or payer pages)
            apply_transactions(self.db, x["id"], pey.txs[x["qr"]["id"]])
        for k in range(1, 4):  # the scheduler runs every 5 min; leases last at most 60 s
            sweep(self.db, pey, now=NOW + 300 * k)
        self.assertEqual(get_order(self.db, old["id"])["status"], "paid")
        self.assertIn(old["qr"]["id"], pey.queries)

    # con 50 órdenes más nuevas ya pagadas, la pendiente más vieja sigue entrando al barrido
    def test_sweep_sees_an_order_behind_fifty_newer_ones(self):
        old = self.order(attempt="attempt-old", max_live=None)
        pey = FakePey({old["qr"]["id"]: [paid("T-old", 100, NOW + 2)]})
        for i in range(50):
            x = self.order(attempt=f"attempt-n{i:02}", now=NOW + 1, max_live=None)
            apply_transactions(self.db, x["id"], [paid(f"T{i}", 100, NOW + 3)])
        sweep(self.db, pey, now=NOW + 300)
        self.assertEqual(get_order(self.db, old["id"])["status"], "paid")
        self.assertIn(old["qr"]["id"], pey.queries)

    def test_read_reconcile_failure_shortens_lease(self):
        r = self.order()
        logs = []
        reconcile_on_read(self.db, FakePey(query_fails=True), [get_order(self.db, r["id"])], now=NOW, log=logs.append)
        self.assertEqual(logs, [f"reconcile order {r['id']}: 503"])
        self.assertIsNone(reserve(self.db, f"recon:{r['id']}", 30, now=NOW + 4))
        self.assertTrue(reserve(self.db, f"recon:{r['id']}", 30, now=NOW + 5))

    # sin rid el ítem del presupuesto no crece (cada escritura costaría más WCU que las aprovisionadas)
    def test_spend_item_stays_small_without_rid(self):
        reserve_spend(self.db, "spend", 1, 100, 3600, now=NOW, rid="r1")
        for _ in range(3):
            self.assertTrue(reserve_spend(self.db, "spend", 1, 100, 3600, now=NOW + 1))
        self.assertEqual(self.db.get("LIMIT#spend")["rids"], {"r1"})
        self.assertTrue(reserve_spend(self.db, "spend", 1, 100, 3600, now=NOW + 3600))
        self.assertNotIn("rids", self.db.get("LIMIT#spend"))

    # reserva de gasto concurrente en el límite
    def test_concurrent_spend_reservation_at_cap(self):
        oks = burst(8, lambda _: reserve_spend(self.db, "spend", 30, 100, 3600, now=NOW))
        self.assertEqual(sum(oks), 3)
        self.assertEqual(int(self.db.get("LIMIT#spend")["value"]), 90)
        self.db.update("LIMIT#spend", "SET #value = :v", v=90)
        racer = lambda: reserve_spend(self.db, "spend", 10, 100, 3600, now=NOW)  # noqa: E731
        self.assertEqual(sorted(burst(2, lambda _: racer())), [False, True])

    # PIN en ráfaga y devolución en ventana vieja
    def test_pin_burst_and_refund_in_old_window(self):
        ns = burst(12, lambda _: count_failure(self.db, "9.9.9.9", 60, now=NOW)[0])
        self.assertEqual(sorted(ns), list(range(1, 13)))  # each attempt reserved exactly one slot
        refund_attempt(self.db, "9.9.9.9", NOW + 60)
        self.assertEqual(count_failure(self.db, "9.9.9.9", 60, now=NOW)[0], 12)
        n, until = count_failure(self.db, "9.9.9.9", 60, now=NOW + 60)  # new window
        refund_attempt(self.db, "9.9.9.9", NOW + 60)  # a refund from the old window
        self.assertEqual(count_failure(self.db, "9.9.9.9", 60, now=NOW + 61), (n + 1, until))
        refund_attempt(self.db, "9.9.9.9", until)
        refund_attempt(self.db, "9.9.9.9", until)
        refund_attempt(self.db, "9.9.9.9", until)
        self.assertEqual(int(self.db.get("LIMIT#pin:9.9.9.9")["value"]), 0)  # never below zero


if __name__ == "__main__":
    unittest.main()
