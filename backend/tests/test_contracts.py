"""Runs test/contracts/http.json against the Python router in process (HTTP API v2 events). Semantics of steps and matching: the file's "about" field."""
import base64
import gzip
import json
import os
import sys
import threading
import time
import unittest
from unittest import mock
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import router
from helpers import claims, FakePey, new_db, paid
from router import make_handler
from test_webhook import SECRET, signed

SPEC = json.loads((Path(__file__).resolve().parents[2] / "test/contracts/http.json").read_text())
# Contracts not ported to AWS yet: skipped by exact name and printed, so a rename never skips more. Empty: all run.
NOT_PORTED = set()
assert NOT_PORTED <= {s["name"] for s in SPEC["scenarios"]}, "a skipped contract no longer exists by that name"
IP = "203.0.113.7"


def fill(v, vars_):
    if isinstance(v, str):
        for k, x in vars_.items():
            v = v.replace("{" + k + "}", str(x))
        return v
    if isinstance(v, list):
        return [fill(x, vars_) for x in v]
    if isinstance(v, dict):
        return {k: fill(x, vars_) for k, x in v.items()}
    return v


def js_str(v):
    """String(v) as JS does for JSON scalars."""
    if isinstance(v, bool):
        return "true" if v else "false"
    if v is None:
        return "null"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


def match(t, got, want, at="body"):
    if want == "$absent":
        return t.assertIsInstance(got, _Missing, f"{at} must be absent")
    if want == "$any":
        return t.assertFalse(got is None or isinstance(got, _Missing), f"{at} must be present")
    if isinstance(want, list):
        t.assertIsInstance(got, list, f"{at} must be an array")
        t.assertEqual(len(got), len(want), f"{at} length")
        for i, w in enumerate(want):
            match(t, got[i], w, f"{at}[{i}]")
        return
    if isinstance(want, dict):
        if "$len" in want:
            return t.assertEqual(len(got), want["$len"], f"{at} length")
        t.assertIsInstance(got, dict, f"{at} must be an object")
        for k, w in want.items():
            match(t, got.get(k, MISSING), w, f"{at}.{k}")
        return
    t.assertEqual(js_str(got), js_str(want), at)


class _Missing:
    pass


MISSING = _Missing()


def matches(t, got, want):
    try:
        match(t, got, want)
        return True
    except AssertionError:
        return False


def event(method, path, headers, body, b64=False, sub="owner"):
    e = {"version": "2.0", "rawPath": path, "headers": headers, "isBase64Encoded": b64,
         "requestContext": {"http": {"method": method, "path": path, "sourceIp": IP}, **claims(sub)}}
    if body is not None:
        e["body"] = base64.b64encode(body).decode() if b64 else body.decode()
    return e


def build(st, vars_):
    if "webhook" in st:
        w = st["webhook"]
        body, h = signed(w["id"], fill(w["event"], vars_))
        sign = w.get("sign", "valid")
        if sign == "none":
            h = {}
        if sign == "altered":
            body += b" "
        return event("POST", "/webhook", {"content-type": "application/json", **h}, body, b64=True)  # signature over decoded bytes
    r = st["req"]
    method = r["method"]
    if "rawBody" in r:
        body = r["rawBody"].encode()
    elif "body" in r:
        body = json.dumps(fill(r["body"], vars_)).encode()
    else:
        body = b"{}" if method == "POST" else None
    return event(method, fill(r["path"], vars_), {"content-type": "application/json"}, body, sub=r.get("sub", "owner"))


def run(t, sc):
    cfg = SPEC["config"]
    pp = sc.get("pey", {})
    txs = [{**{k: v for k, v in x.items() if k != "datePaidOffset"}, "datePaid": int(time.time()) + x["datePaidOffset"]}
           for x in pp.get("txs", [])]
    h = make_handler(new_db(), FakePey(txs, create_fails=pp.get("createFails", False), query_fails=pp.get("queryFails", False)),
                     SECRET, cfg["holder"], charge_mode=cfg["chargeMode"], log=lambda m: None)

    def send(e):
        r = h(e)
        return r["statusCode"], r["body"], json.loads(r["body"]) if r["body"] else None

    vars_ = {}
    for st in sc["steps"]:
        where = f"webhook {st['webhook']['id']}" if "webhook" in st else f"{st['req']['method']} {st['req']['path']}"
        if "parallel" in st:
            n = st["parallel"]
            gate = threading.Barrier(n)  # really concurrent: all handlers start together

            def one(i):
                e = build(st, {**vars_, "i": i})
                gate.wait()
                return send(e)
            with ThreadPoolExecutor(n) as ex:
                rs = list(ex.map(one, range(1, n + 1)))
            by = {}
            for code, _, _ in rs:
                by[str(code)] = by.get(str(code), 0) + 1
            t.assertEqual(by, st["statuses"], f"{where} statuses")
            if "count" in st:
                t.assertEqual(sum(matches(t, j, st["count"]["where"]) for _, _, j in rs), st["count"]["n"], f"{where} count")
            continue
        for _ in range(st.get("repeat", 1)):
            code, text, j = send(build(st, vars_))
            t.assertEqual(code, st["status"], f"{where}: {text}")
            if "bodyExcludes" in st:
                t.assertNotIn(st["bodyExcludes"], text, f"{where} leaks detail")
            if "body" in st:
                match(t, j, fill(st["body"], vars_), where)
            for k, field in st.get("save", {}).items():
                vars_[k] = j[field]


class Contracts(unittest.TestCase):
    pass


for _sc in SPEC["scenarios"]:
    def _t(self, sc=_sc):
        if sc["name"] in NOT_PORTED:
            print(f"contract skipped (not ported): {sc['name']}", file=sys.stderr)
            self.skipTest("not ported")
        run(self, sc)
    setattr(Contracts, f"test_{_sc['name']}", _t)


class RouterEdges(unittest.TestCase):
    """Router rules outside the shared contracts."""

    def test_edges(self):
        pey = FakePey()
        h = make_handler(new_db(), pey, SECRET, charge_mode="live", log=lambda m: None)
        req = lambda body: h(event("POST", "/api/orders", {}, body))["statusCode"]  # noqa: E731
        # invalid catalog lines: rejected, never downgraded to a manual charge even with concept and amount
        self.assertEqual(req(json.dumps({"lines": [{"id": "pizza", "qty": 1}], "catalogVersion": 0, "concept": "t", "amount": 1}).encode()), 400)
        self.assertEqual(pey.created, [])
        # tampered amount, concept or price next to lines: the QR carries the catalog amount and concept
        self.assertEqual(req(json.dumps({"lines": [{"id": "cafe", "qty": 1, "priceCents": 1}], "catalogVersion": 0, "amount": 999, "concept": "regalo"}).encode()), 201)
        self.assertEqual((pey.created[-1]["amount_cents"], pey.created[-1]["concept"]), (3000, "1 café"))
        self.assertEqual(req(b" " * (64 * 1024 + 1)), 413)
        self.assertEqual(req(b"[1]"), 400)
        bad = lambda: json.loads(h(event("POST", "/api/orders", {}, json.dumps(  # noqa: E731
            {"concept": "t", "amount": 1, "attempt": "abcdefgh\n"}).encode()))["body"])["id"]
        self.assertNotEqual(bad(), bad())  # a malformed attempt is never used as a key: each POST gets a fresh one
        self.assertIn("x-frame-options", h(event("GET", "/nope", {}, None))["headers"])


class Pages(unittest.TestCase):
    """Only the two pages and voice.js are served, with the security headers, and before SSM."""

    def test_pages(self):
        router._app = None
        get = lambda p: router.handler(event("GET", p, {}, None), None)  # noqa: E731
        for path, ctype, marker in (("/", "text/html", "api('/catalog')"), ("/pay/abc-1", "text/html", "/api/payment/"),
                                    ("/voice.js", "javascript", "")):
            r = get(path)
            self.assertEqual(r["statusCode"], 200, path)
            self.assertIn(ctype, r["headers"]["content-type"])
            self.assertIn("content-security-policy", r["headers"])
            self.assertEqual((r["headers"]["content-encoding"], r["isBase64Encoded"]), ("gzip", True))
            self.assertIn(marker, gzip.decompress(base64.b64decode(r["body"])).decode())
        self.assertIsNone(router._app)  # no SSM read for pages
        h = make_handler(new_db(), FakePey(), SECRET, log=lambda m: None)
        for p in ("/pagar/abc", "/mockup.html", "/public/mockup.html", "/cashier.html", "/pay.html", "/pay/a/b", "/.env",
                  "/package.json", "/../.env", "/pay/../.env"):
            self.assertEqual(h(event("GET", p, {}, None))["statusCode"], 404, p)
        self.assertEqual(h(event("POST", "/", {}, b"{}"))["statusCode"], 404)


class SignInConfig(unittest.TestCase):
    def test_config_route_and_csp_follow_the_environment(self):
        env = {"COGNITO_URL": "https://x.auth.example", "COGNITO_CLIENT_ID": "c1"}
        with mock.patch.dict(os.environ, env):
            r = router.handler(event("GET", "/config", {}, None, sub=None), None)
        self.assertEqual(json.loads(r["body"]), {"authUrl": env["COGNITO_URL"], "clientId": "c1"})
        self.assertIn("connect-src 'self' https://x.auth.example;", r["headers"]["content-security-policy"])


class LambdaEntry(unittest.TestCase):
    """router.handler dispatch, with the per-instance app injected (never SSM or real AWS)."""

    def tearDown(self):
        router._app = None

    def test_dispatch(self):
        from core import create_order, get_order
        router._app = None
        self.assertEqual(router.handler(event("GET", "/health", {}, None), None)["statusCode"], 200)  # no app built
        self.assertIsNone(router._app)
        db, now = new_db(), int(time.time())
        pey = FakePey([paid("T1", 100, now)])
        oid = create_order(db, pey, "t", 100)["id"]
        router._app = {"db": db, "http": None, "context": lambda mid: {"db": db, "pey": pey}}
        self.assertEqual(router.handler({"action": "sweep"}, None), {"ok": True})
        self.assertEqual(get_order(db, oid)["status"], "paid")  # the scheduled sweep confirmed it without a read
        with self.assertRaises(ValueError):
            router.handler({"action": "other"}, None)
        with self.assertRaises(ValueError):
            router.handler({}, None)


if __name__ == "__main__":
    unittest.main()
