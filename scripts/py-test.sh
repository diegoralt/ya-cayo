#!/bin/sh
# Python suite of the AWS backend (plan docs/changes/2026-12-01-wordpress-bounty). Run from anywhere. Requires Docker.
# 1) CDK cost-guard assertions + synth (no AWS account needed). 2) WooCommerce plugin on PHP in Docker. 3) backend/ tests against DynamoDB Local
# (fresh in-memory container on 127.0.0.1 only, removed at exit; never a real AWS endpoint).
# --smoke <url>: read-only HTTP check of a deployed stage instead of the suite (no Docker, no PIN).
# Uses infra/.venv (Python 3.14), synced with infra/requirements.txt on every run. CDK CLI pinned via npx.
set -eu
if [ "${1:-}" = "--smoke" ]; then
  URL="${2:?uso: sh scripts/py-test.sh --smoke <url>}"
  # /api/payment/…=404 comes from the Lambda: a 401 would mean the sign-in covers the payer route.
  for check in /health=200 /=200 /config=200 /api/orders=401 /api/payment/smoke-check=404; do
    path=${check%=*}
    got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 35 "${URL%/}$path") || got="error de curl $?"
    echo "$path -> $got"
    [ "$got" = "${check#*=}" ] || { echo "smoke: FALLÓ (esperado ${check#*=})"; exit 1; }
  done
  echo "smoke: ok"
  exit 0
fi
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME=ya-cayo-ddb-test
PORT=${DDB_TEST_PORT:-8001}
IMAGE=amazon/dynamodb-local:3.3.2
unset AWS_PROFILE AWS_DEFAULT_PROFILE AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN

cd "$ROOT/infra"
[ -x .venv/bin/python ] || python3.14 -m venv .venv
.venv/bin/pip install -q --disable-pip-version-check -r requirements.txt
PY="$ROOT/infra/.venv/bin/python"
PYTHONPATH=. "$PY" -m unittest discover -s tests
npx -y aws-cdk@2.1149.0 synth --quiet >/dev/null

docker info >/dev/null 2>&1 || { echo "ERROR: Docker no está arrancado"; exit 1; }
# WooCommerce plugin: syntax + its signature vector (shared with backend/tests/test_store.py), on a pinned PHP.
PHP_IMAGE=php:8.3.14-cli
docker run --rm -v "$ROOT/wordpress:/w:ro" "$PHP_IMAGE" php -l /w/ya-cayo-woocommerce/ya-cayo-woocommerce.php >/dev/null
docker run --rm -v "$ROOT/wordpress:/w:ro" "$PHP_IMAGE" php /w/tests/plugin-test.php
docker rm -f "$NAME" >/dev/null 2>&1 || true
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker run -d --rm --name "$NAME" -p "127.0.0.1:$PORT:8000" "$IMAGE" -jar DynamoDBLocal.jar -inMemory -sharedDb >/dev/null
export DDB_ENDPOINT="http://127.0.0.1:$PORT"
i=0
until "$PY" -c "import boto3; boto3.session.Session(aws_access_key_id='local', aws_secret_access_key='local', region_name='us-east-1').client('dynamodb', endpoint_url='$DDB_ENDPOINT').list_tables()" >/dev/null 2>&1; do
  i=$((i + 1)); [ "$i" -le 30 ] || { echo "ERROR: DynamoDB Local no respondió en 30 s"; exit 1; }
  sleep 1
done

cd "$ROOT/backend"
PYTHONPATH=.:tests "$PY" -m unittest discover -s tests
echo "py-test: ok"
