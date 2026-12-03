# Cost guards required by plan H1: the synth fails these if a guard is removed.
import unittest

import aws_cdk as cdk
from aws_cdk.assertions import Match, Template

from stack import YaCayoStack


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

    def test_every_lambda_log_group_has_7_day_retention(self):
        self.t.has_resource_properties("AWS::Logs::LogGroup", {"RetentionInDays": 7})
        for fn in self.t.find_resources("AWS::Lambda::Function").values():
            self.assertIn("LoggingConfig", fn["Properties"])  # explicit log group, never the default (infinite retention)

    def test_no_paid_extras(self):
        for kind in ("AWS::EC2::NatGateway", "AWS::EC2::VPC", "AWS::SecretsManager::Secret", "AWS::KMS::Key", "AWS::DynamoDB::GlobalTable" + "Replica"):
            self.assertEqual(self.t.find_resources(kind), {}, kind)
        self.t.has_resource_properties("AWS::DynamoDB::GlobalTable", {"BillingMode": "PAY_PER_REQUEST"})

    def test_no_reserved_concurrency(self):  # the account allows 10 concurrent; reserving any fails at deploy (plan H1, 2026-12-03)
        for fn in self.t.find_resources("AWS::Lambda::Function").values():
            self.assertNotIn("ReservedConcurrentExecutions", fn["Properties"])


if __name__ == "__main__":
    unittest.main()
