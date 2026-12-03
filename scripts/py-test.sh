#!/bin/sh
# Python suite of the AWS backend (plan docs/changes/2026-12-01-wordpress-bounty). Run from anywhere.
# H1: CDK cost-guard assertions + synth (no AWS account needed). From H2: backend tests against DynamoDB Local in Docker.
# Uses infra/.venv (Python 3.14); creates it from infra/requirements.txt if missing. CDK CLI pinned via npx.
set -eu
cd "$(dirname "$0")/../infra"
[ -x .venv/bin/python ] || { python3.14 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; }
PYTHONPATH=. .venv/bin/python -m unittest discover -s tests
npx -y aws-cdk@2.1149.0 synth --quiet >/dev/null
echo "py-test: ok"
