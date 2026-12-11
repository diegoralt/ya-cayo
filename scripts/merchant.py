#!/usr/bin/env python3
"""Internal sign-up of cashier users (plan docs/changes/2026-12-10-merchant-accounts, decision 9).

  infra/.venv/bin/python scripts/merchant.py add <merchant> <email>   # create or repeat; asks credentials without echo
  infra/.venv/bin/python scripts/merchant.py resend <email>           # new temporary password (the first one expired)
  infra/.venv/bin/python scripts/merchant.py off <merchant>           # nobody of that merchant gets in, from the next request

<merchant> is `-` for the installation's current merchant (no credentials to ask: it keeps /yacayo/*).
Uses AWS profile `yacayo` and the stack outputs. Writes to production."""
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
from core import MAX_MERCHANTS, MERCHANT_ID, Db  # noqa: E402

PROFILE, STACK = "yacayo", "YaCayo"
SECRETS = (("pey-api-key", "API key de pey"), ("webhook-secret", "Secreto del webhook de pey (whsec_…)"),
           ("holder", "Titular de la cuenta (lo ve quien paga)"))
HOME = "https://pey.drkingsia.com"


def create_user(idp, pool, email, resend=False):
    """The user's `sub`. email_verified: without it Cognito cannot send a password recovery code."""
    extra = {"MessageAction": "RESEND"} if resend else {"UserAttributes": [{"Name": "email", "Value": email}, {"Name": "email_verified", "Value": "true"}]}
    try:
        attrs = idp.admin_create_user(UserPoolId=pool, Username=email, DesiredDeliveryMediums=["EMAIL"], **extra)["User"]["Attributes"]
    except idp.exceptions.UsernameExistsException:
        attrs = idp.admin_get_user(UserPoolId=pool, Username=email)["UserAttributes"]
    return next(a["Value"] for a in attrs if a["Name"] == "sub")


def store_secrets(ssm, merchant, ask):
    for name, label in SECRETS:
        path = f"/yacayo/merchants/{merchant}/{name}"
        try:
            ssm.get_parameter(Name=path)  # without decryption: only whether it exists
            exists = True
        except ssm.exceptions.ParameterNotFound:
            exists = False
        value = ask(f"{label}{' (Enter conserva la actual)' if exists else ''}: ").strip()
        if value:
            ssm.put_parameter(Name=path, Value=value, Type="SecureString", Overwrite=True)
        elif not exists:
            raise SystemExit("Sin ese dato el negocio queda apagado.")


def add(db, idp, ssm, pool, merchant, email, ask=getpass.getpass):
    """Every step can be repeated; the merchant is switched on only at the end."""
    others = {i["sk"] for i in db.query("MERCHANTS")}
    if merchant and merchant not in others and len(others) >= MAX_MERCHANTS - 1:
        raise SystemExit(f"Ya hay {MAX_MERCHANTS} negocios: el barrido no atendería otro.")
    sub = create_user(idp, pool, email)
    if not db.put({"pk": f"USER#{sub}", "sk": "_", "merchant": merchant}):
        owner = db.get(f"USER#{sub}")["merchant"]
        if owner != merchant:
            raise SystemExit(f"Ese correo ya pertenece al negocio «{owner or '-'}»; no se cambia.")
    if merchant:
        store_secrets(ssm, merchant, ask)
    switch(db, merchant, True)


def switch(db, merchant, on):
    if merchant:  # the sweep's list of the other merchants (the installation's own is always swept)
        db.put({"pk": "MERCHANTS", "sk": merchant}, cond=None)
    db.put({"pk": f"MERCHANT#{merchant}", "sk": "_", "on": on}, cond=None)


def main(argv):
    usage = SystemExit(__doc__)
    if len(argv) < 2 or (argv[0], len(argv)) not in (("add", 3), ("resend", 2), ("off", 2)):
        raise usage
    merchant = ""
    if argv[0] != "resend" and argv[1] != "-":
        merchant = argv[1]
        if not MERCHANT_ID.fullmatch(merchant):
            raise SystemExit("Negocio: de 1 a 12 letras minúsculas o números, o `-`.")
    import boto3
    aws = boto3.Session(profile_name=PROFILE)
    out = {o["OutputKey"]: o["OutputValue"] for o in aws.client("cloudformation").describe_stacks(StackName=STACK)["Stacks"][0]["Outputs"]}
    idp = aws.client("cognito-idp")
    if argv[0] == "resend":
        create_user(idp, out["UserPoolId"], argv[1], resend=True)
        return print("Invitación reenviada.")
    db = Db(aws.resource("dynamodb").meta.client, out["TableName"])
    if argv[0] == "off":
        switch(db, merchant, False)
        return print("Negocio apagado.")
    add(db, idp, aws.client("ssm"), out["UserPoolId"], merchant, argv[2])
    print("Listo. Si el usuario es nuevo, le llega un correo con su contraseña temporal.")
    if merchant:
        print(f"Webhook a registrar en su portal de pey: {HOME}/webhook/{merchant}")


if __name__ == "__main__":
    main(sys.argv[1:])
