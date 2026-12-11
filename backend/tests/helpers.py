"""Test helpers: a fresh table per test on DynamoDB Local (never real AWS) and a pey double."""
import itertools
import os
import uuid
from urllib.parse import urlparse

os.environ.pop("AWS_PROFILE", None)  # an inherited profile must never point the suite at a real account
import boto3  # noqa: E402

from core import Db  # noqa: E402

ENDPOINT = os.environ.get("DDB_ENDPOINT", "http://127.0.0.1:8001")
assert urlparse(ENDPOINT).hostname in ("127.0.0.1", "localhost"), "the suite only runs against DynamoDB Local"
_client = boto3.session.Session(aws_access_key_id="local", aws_secret_access_key="local", region_name="us-east-1") \
    .resource("dynamodb", endpoint_url=ENDPOINT).meta.client


def new_db():
    """Same keys and capacity as infra/stack.py."""
    name = f"t-{uuid.uuid4().hex}"
    _client.create_table(
        TableName=name,
        KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
        AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}],
        ProvisionedThroughput={"ReadCapacityUnits": 10, "WriteCapacityUnits": 10},
    )
    db = Db(_client, name)
    associate(db)
    return db


def associate(db, sub="owner", merchant="", on=True):
    """What scripts/merchant.py will write: the user's merchant and the merchant's switch."""
    root = db.for_merchant("")
    root.put({"pk": f"USER#{sub}", "sk": "_", "merchant": merchant}, cond=None)
    root.put({"pk": f"MERCHANT#{merchant}", "sk": "_", "on": on}, cond=None)


def claims(sub):
    """requestContext.authorizer as API Gateway builds it from a verified JWT; none without a user."""
    return {"authorizer": {"jwt": {"claims": {"sub": sub}}}} if sub else {}


_qr_ids = itertools.count(1)  # unique across doubles in a test, like pey's


class FakePey:
    """txs: list returned for any QR, or {qr_id: list}. on_create(kw) runs inside create_qr (to interleave rivals)."""

    def __init__(self, txs=(), create_fails=False, query_fails=False, on_create=None):
        self.txs, self.create_fails, self.query_fails, self.on_create = txs, create_fails, query_fails, on_create
        self.created, self.queries = [], []

    def create_qr(self, **kw):
        self.created.append(kw)
        self.last_id = f"QR{next(_qr_ids)}"
        if self.on_create:
            self.on_create(kw)
        if self.create_fails:
            raise RuntimeError("internal-secret")
        return {"id": self.last_id, "qrString": "cadena", "qrImage": "AAAA"}

    def list_qr_transactions(self, qr_id):
        self.queries.append(qr_id)
        if self.query_fails:
            raise RuntimeError("503")
        return list(self.txs.get(qr_id, []) if isinstance(self.txs, dict) else self.txs)


def paid(tx_id, amount_cents, date_paid, currency="MXN"):
    return {"id": tx_id, "status": "PAID", "amountCents": amount_cents, "currency": currency, "datePaid": date_paid}


def once_before_tx(db, rival):
    """Deterministic race: the next db.tx first runs `rival` (a competing writer), then proceeds with stale reads."""
    orig, fired = db.tx, []

    def tx(*items):
        if not fired:
            fired.append(1)
            rival()
        return orig(*items)
    db.tx = tx


class LostResponse:
    """Client proxy: the next `n` calls of `op` are applied by DynamoDB, then raise as if the response was lost."""

    def __init__(self, client, op, n=1):
        self._c, self._op, self._n = client, op, n

    def __getattr__(self, name):
        f = getattr(self._c, name)
        if name != self._op:
            return f

        def wrapped(**kw):
            r = f(**kw)
            if self._n > 0:
                self._n -= 1
                raise ConnectionError("response lost after the write was applied")
            return r
        return wrapped
