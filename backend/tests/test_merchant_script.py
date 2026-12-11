"""scripts/merchant.py against DynamoDB Local and doubles of Cognito and SSM."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

from helpers import new_db

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import merchant  # noqa: E402


class Exists(Exception):
    pass


class Missing(Exception):
    pass


class Idp:
    exceptions = SimpleNamespace(UsernameExistsException=Exists)

    def __init__(self):
        self.users = {}

    def admin_create_user(self, Username, **kw):
        if Username in self.users:
            raise Exists()
        self.users[Username] = kw["UserAttributes"] + [{"Name": "sub", "Value": f"sub-{Username}"}]
        return {"User": {"Attributes": self.users[Username]}}

    def admin_get_user(self, Username, **kw):
        return {"UserAttributes": self.users[Username]}


class Ssm:
    exceptions = SimpleNamespace(ParameterNotFound=Missing)

    def __init__(self):
        self.p = {}

    def get_parameter(self, Name):
        if Name not in self.p:
            raise Missing()

    def put_parameter(self, Name, Value, Type, Overwrite):
        assert Type == "SecureString"
        self.p[Name] = Value


class SignUp(unittest.TestCase):
    def setUp(self):
        self.db, self.idp, self.ssm = new_db(), Idp(), Ssm()

    def add(self, mid, email, answers=()):
        it = iter(answers)
        merchant.add(self.db, self.idp, self.ssm, "pool", mid, email, ask=lambda label: next(it))

    def item(self, pk):
        return self.db.get(pk) or {}

    def test_new_merchant_is_on_only_with_both_credentials_and_repeating_keeps_them(self):
        with self.assertRaises(SystemExit):
            self.add("b", "b@x.mx", ["key", "whsec_x", ""])
        self.assertNotIn("on", self.item("MERCHANT#b"))
        self.add("b", "b@x.mx", ["", "", "Titular B"])  # repeat: Enter keeps what is already stored
        self.assertEqual(self.ssm.p, {"/yacayo/merchants/b/pey-api-key": "key", "/yacayo/merchants/b/webhook-secret": "whsec_x",
                                      "/yacayo/merchants/b/holder": "Titular B"})
        self.assertEqual((self.item("USER#sub-b@x.mx")["merchant"], self.item("MERCHANT#b")["on"]), ("b", True))
        self.assertEqual([i["sk"] for i in self.db.query("MERCHANTS")], ["b"])  # what the sweep reads
        self.assertIn({"Name": "email_verified", "Value": "true"}, self.idp.users["b@x.mx"])

    def test_current_merchant_asks_nothing_and_a_user_never_changes_owner(self):
        self.add("", "d@x.mx")
        with self.assertRaises(SystemExit):
            self.add("b", "d@x.mx", ["k", "s"])
        self.assertEqual((self.item("USER#sub-d@x.mx")["merchant"], self.ssm.p), ("", {}))
        merchant.switch(self.db, "", False)
        self.assertIs(self.item("MERCHANT#")["on"], False)

    def test_a_sixth_merchant_is_refused_before_creating_anything(self):
        for m in ("a", "b", "c", "d"):
            merchant.switch(self.db, m, True)
        with self.assertRaises(SystemExit):
            self.add("e", "e@x.mx", ["k", "s", "t"])
        self.assertEqual((self.idp.users, self.ssm.p), ({}, {}))
        self.add("d", "d@x.mx", ["k", "s", "t"])  # an existing one can still be repeated

    def test_arguments(self):
        for bad in ([], ["add", "a#b", "x@x.mx"], ["add", "b"], ["off"], ["drop", "b"]):
            with self.assertRaises(SystemExit):
                merchant.main(bad)


if __name__ == "__main__":
    unittest.main()
