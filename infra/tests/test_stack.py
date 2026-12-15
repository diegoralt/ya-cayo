# Cost guards required by plan H1: the synth fails these if a guard is removed.
import json
import unittest

import aws_cdk as cdk
from aws_cdk.assertions import Match, Template

from stack import THROTTLE, WEBHOOK_THROTTLE, YaCayoStack, webhook_throttle


class CostGuards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = Template.from_stack(YaCayoStack(cdk.App(), "T"))

    def test_budget_with_email_alerts(self):
        self.t.has_resource_properties("AWS::Budgets::Budget", {
            "Budget": Match.object_like({"BudgetLimit": {"Amount": 1, "Unit": "USD"}, "TimeUnit": "MONTHLY"}),
            "NotificationsWithSubscribers": Match.array_with([Match.object_like({"Notification": Match.object_like({"NotificationType": "ACTUAL"})})]),
        })

    def test_http_api_throttled(self):
        self.t.has_resource_properties("AWS::ApiGatewayV2::Stage", {
            "DefaultRouteSettings": {"ThrottlingRateLimit": Match.any_value(), "ThrottlingBurstLimit": Match.any_value()},
        })

    def test_pey_webhook_has_its_own_throttle_buckets(self):  # audit 2026-12-11: anonymous traffic on $default must not starve it
        stage = next(iter(self.t.find_resources("AWS::ApiGatewayV2::Stage").values()))["Properties"]
        want = {"ThrottlingRateLimit": WEBHOOK_THROTTLE["rate_limit"], "ThrottlingBurstLimit": WEBHOOK_THROTTLE["burst_limit"]}
        self.assertEqual(stage["RouteSettings"], {"POST /webhook": want, "POST /webhook/{merchant}": want})
        self.assertGreater(want["ThrottlingRateLimit"], 0)
        self.assertLessEqual(want["ThrottlingRateLimit"], THROTTLE["rate_limit"])

    def test_stage_waits_for_the_routes_its_settings_name(self):  # first deploy of the webhook routes failed with a 404 on the stage
        res = self.t.to_json()["Resources"]
        stage = next(v for v in res.values() if v["Type"] == "AWS::ApiGatewayV2::Stage")
        for key in ("POST /webhook", "POST /webhook/{merchant}"):
            ids = [k for k, v in res.items() if v["Type"] == "AWS::ApiGatewayV2::Route" and v["Properties"]["RouteKey"] == key]
            self.assertEqual(len(ids), 1)
            self.assertIn(ids[0], stage.get("DependsOn", []))

    def test_emergency_cut_zeroes_the_webhook_buckets_too(self):  # infra/README.md: THROTTLE to 0 must stop everything
        self.assertEqual(webhook_throttle({"rate_limit": 0, "burst_limit": 0}), {"rate_limit": 0, "burst_limit": 0})
        self.assertEqual(webhook_throttle({"rate_limit": 50, "burst_limit": 500}), {"rate_limit": 1, "burst_limit": 5})  # never above the default

    def test_table_is_recoverable_and_protected_and_not_replaced(self):
        tables = self.t.find_resources("AWS::DynamoDB::Table")
        self.assertEqual(list(tables), ["TableCD117FA1"])  # same logical id: CloudFormation updates it in place
        t = tables["TableCD117FA1"]
        self.assertEqual((t["DeletionPolicy"], t["UpdateReplacePolicy"]), ("Retain", "Retain"))
        self.assertIs(t["Properties"]["DeletionProtectionEnabled"], True)
        self.assertEqual(t["Properties"]["PointInTimeRecoverySpecification"], {"PointInTimeRecoveryEnabled": True})

    def test_every_lambda_log_group_has_7_day_retention(self):
        self.t.has_resource_properties("AWS::Logs::LogGroup", {"RetentionInDays": 7})
        for fn in self.t.find_resources("AWS::Lambda::Function").values():
            self.assertIn("LoggingConfig", fn["Properties"])  # explicit log group, never the default (infinite retention)

    def test_no_paid_extras(self):
        for kind in ("AWS::EC2::NatGateway", "AWS::EC2::VPC", "AWS::SecretsManager::Secret", "AWS::KMS::Key", "AWS::DynamoDB::GlobalTable", "AWS::ApplicationAutoScaling::ScalableTarget"):
            self.assertEqual(self.t.find_resources(kind), {}, kind)

    def test_dynamodb_within_always_free_capacity(self):  # 25 RCU / 25 WCU per account, all tables and indexes together
        rcu = wcu = 0
        for t in self.t.find_resources("AWS::DynamoDB::Table").values():
            p = t["Properties"]
            self.assertEqual(p.get("BillingMode", "PROVISIONED"), "PROVISIONED")
            for th in [p["ProvisionedThroughput"]] + [g["ProvisionedThroughput"] for g in p.get("GlobalSecondaryIndexes", [])]:
                rcu += th["ReadCapacityUnits"]; wcu += th["WriteCapacityUnits"]
        self.assertLessEqual(rcu, 25); self.assertLessEqual(wcu, 25)

    def test_no_reserved_concurrency(self):  # the account allows 10 concurrent; reserving any fails at deploy (plan H1, 2026-12-03)
        for fn in self.t.find_resources("AWS::Lambda::Function").values():
            self.assertNotIn("ReservedConcurrentExecutions", fn["Properties"])


class Package(unittest.TestCase):
    def test_only_backend_modules_and_the_three_pages(self):
        from pathlib import Path
        from stack import lambda_package
        root = Path(lambda_package())
        files = {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()}
        self.assertEqual({f for f in files if f.startswith("public/")}, {"public/cashier.html", "public/pay.html", "public/voice.js"})
        self.assertTrue({"router.py", "core.py", "catalog.py", "pey.py", "reconciliation.py", "agent.py"} <= files)
        self.assertTrue(all(f.endswith(".py") and "/" not in f for f in files if not f.startswith("public/")), files)


class Wiring(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = Template.from_stack(YaCayoStack(cdk.App(), "T"))

    def test_router_owns_the_default_route(self):
        self.t.resource_count_is("AWS::Lambda::Function", 1)
        self.t.has_resource_properties("AWS::Lambda::Function", {"Handler": "router.handler", "Timeout": Match.any_value()})
        for fn in self.t.find_resources("AWS::Lambda::Function").values():
            self.assertLess(fn["Properties"]["Timeout"], 30)  # HTTP API integrations time out at 30 s
        self.t.has_resource_properties("AWS::ApiGatewayV2::Route", {"RouteKey": "$default"})

    def test_agent_settings_and_no_key_in_the_environment(self):
        env = next(iter(self.t.find_resources("AWS::Lambda::Function").values()))["Properties"]["Environment"]["Variables"]
        self.assertEqual({k: v for k, v in env.items() if k.startswith("AGENT_")}, {
            "AGENT_MODEL": "mistralai/mistral-nemo", "AGENT_DAILY_BUDGET_MICROUSD": "100000", "AGENT_MAX_CALL_MICROUSD": "200"})
        self.assertFalse([k for k in env if "KEY" in k or "OPENROUTER" in k])

    def test_sweep_every_5_minutes_without_retries(self):
        self.t.has_resource_properties("AWS::Scheduler::Schedule", {
            "ScheduleExpression": "rate(5 minutes)",
            "Target": Match.object_like({"Input": '{"action":"sweep"}', "RetryPolicy": Match.object_like({"MaximumRetryAttempts": 0})}),
        })
        self.t.has_resource_properties("AWS::Lambda::EventInvokeConfig", {"MaximumRetryAttempts": 0})  # async retries too


class SignIn(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = Template.from_stack(YaCayoStack(cdk.App(), "T"))

    def test_only_an_administrator_creates_users_and_the_client_is_public_code_flow(self):
        self.t.has_resource_properties("AWS::Cognito::UserPool", {"AdminCreateUserConfig": {"AllowAdminCreateUserOnly": True}})
        self.t.has_resource_properties("AWS::Cognito::UserPoolClient", {
            "GenerateSecret": False, "AllowedOAuthFlows": ["code"], "CallbackURLs": ["https://pey.drkingsia.com/"]})

    def test_sign_in_pages_are_managed_login_and_emails_are_in_spanish(self):
        self.t.has_resource_properties("AWS::Cognito::UserPool", {
            "UserPoolTier": "ESSENTIALS",
            "AdminCreateUserConfig": Match.object_like({"InviteMessageTemplate": Match.object_like(
                {"EmailMessage": Match.string_like_regexp(r"contraseña temporal")})}),
            "VerificationMessageTemplate": Match.object_like({"EmailMessage": Match.string_like_regexp(r"código.*\{####\}")}),
        })
        pool = next(iter(self.t.find_resources("AWS::Cognito::UserPool").values()))["Properties"]
        invite = pool["AdminCreateUserConfig"]["InviteMessageTemplate"]["EmailMessage"]
        self.assertIn("{username}", invite)
        self.assertIn("{####}", invite)
        verification = pool["VerificationMessageTemplate"]["EmailMessage"]  # also the password recovery code: no {username} there
        self.assertEqual(invite.count("{username}"), 1)
        self.assertEqual(invite.count("{####}"), 1)
        self.assertEqual(verification.count("{####}"), 1)
        self.assertNotIn("{username}", verification)
        for body in (invite, verification):
            self.assertIn("#4538d6", body)  # direction B, inline styles only
            self.assertNotIn("<style", body)
        self.t.has_resource_properties("AWS::Cognito::UserPoolDomain", {"ManagedLoginVersion": 2})
        self.t.has_resource_properties("AWS::Cognito::ManagedLoginBranding", {"ClientId": Match.any_value()})

    def test_cashier_api_needs_a_jwt_and_payer_and_store_do_not(self):
        routes = {r["Properties"]["RouteKey"]: r["Properties"].get("AuthorizationType", "NONE")
                  for r in self.t.find_resources("AWS::ApiGatewayV2::Route").values()}
        self.assertEqual(routes, {"$default": "NONE", "ANY /api/{proxy+}": "JWT", "GET /api/payment/{token}": "NONE",
                                  "POST /api/store": "NONE", "POST /webhook": "NONE", "POST /webhook/{merchant}": "NONE"})


class Domain(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = Template.from_stack(YaCayoStack(cdk.App(), "T"))

    def test_custom_domain_maps_the_whole_stage_and_keeps_execute_api(self):
        self.t.has_resource_properties("AWS::ApiGatewayV2::DomainName", {
            "DomainName": "pey.drkingsia.com",
            "DomainNameConfigurations": [Match.object_like({"CertificateArn": {"Ref": "CertificateArn"}, "EndpointType": "REGIONAL"})],
        })
        self.t.resource_count_is("AWS::ApiGatewayV2::ApiMapping", 1)
        self.t.has_resource_properties("AWS::ApiGatewayV2::ApiMapping", {"ApiMappingKey": Match.absent()})
        self.t.has_resource_properties("AWS::ApiGatewayV2::Api", {"DisableExecuteApiEndpoint": Match.absent()})
        self.t.has_output("CnameTarget", {})
        for kind in ("AWS::CertificateManager::Certificate", "AWS::Route53::RecordSet", "AWS::Route53::HostedZone"):
            self.t.resource_count_is(kind, 0)  # the certificate and DNS are Diego's, outside the stack

    def test_holder_and_certificate_come_from_deploy_parameters_only(self):
        params = self.t.to_json()["Parameters"]
        self.assertTrue(params["HolderName"]["NoEcho"])
        for name in ("HolderName", "CertificateArn"):
            self.assertNotIn("Default", params[name])
        env = next(iter(self.t.find_resources("AWS::Lambda::Function").values()))["Properties"]["Environment"]["Variables"]
        self.assertEqual(env["HOLDER_NAME"], {"Ref": "HolderName"})
        self.assertNotRegex(json.dumps(self.t.to_json()), r"arn:aws:acm:[a-z0-9-]+:[0-9]{12}")


if __name__ == "__main__":
    unittest.main()
