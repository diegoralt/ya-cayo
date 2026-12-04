from pathlib import Path

import aws_cdk as cdk
from aws_cdk import aws_apigatewayv2 as apigw
from aws_cdk import aws_apigatewayv2_integrations as integ
from aws_cdk import aws_budgets as budgets
from aws_cdk import aws_dynamodb as ddb
from aws_cdk import aws_iam as iam
from aws_cdk import aws_lambda as lambda_
from aws_cdk import aws_logs as logs
from constructs import Construct

BACKEND = str(Path(__file__).resolve().parent.parent / "backend")
SSM_PREFIX = "/yacayo/"  # SecureString values are created by Diego outside CloudFormation (CFN cannot create them).
THROTTLE = {"rate_limit": 2, "burst_limit": 10}  # cost guard: bounds requests reaching Lambda (account cap: 10 concurrent).


class YaCayoStack(cdk.Stack):
    def __init__(self, scope: Construct, id: str, **kw) -> None:
        super().__init__(scope, id, **kw)

        alert_email = cdk.CfnParameter(self, "AlertEmail", type="String", description="Budget alert email (passed at deploy time, never committed)")

        # Provisioned (Diego, 2026-12-03): always-free covers 25 RCU/25 WCU per account; on-demand requests are billed.
        # ponytail: fixed capacity, no autoscaling (its CloudWatch alarms cost); transactional writes use 2x WCU.
        table = ddb.Table(
            self, "Table",
            partition_key=ddb.Attribute(name="pk", type=ddb.AttributeType.STRING),
            sort_key=ddb.Attribute(name="sk", type=ddb.AttributeType.STRING),
            billing_mode=ddb.BillingMode.PROVISIONED, read_capacity=10, write_capacity=10,
            time_to_live_attribute="ttl",
            removal_policy=cdk.RemovalPolicy.RETAIN,  # money records survive `cdk destroy`; an idle on-demand table costs nothing
        )

        log_group = logs.LogGroup(self, "HealthLogs", retention=logs.RetentionDays.ONE_WEEK, removal_policy=cdk.RemovalPolicy.DESTROY)
        fn = lambda_.Function(
            self, "Health",
            runtime=lambda_.Runtime.PYTHON_3_13,
            architecture=lambda_.Architecture.ARM_64,
            handler="health.handler",
            code=lambda_.Code.from_asset(BACKEND, exclude=["tests", "__pycache__", "*.pyc"]),
            memory_size=128,
            timeout=cdk.Duration.seconds(10),
            log_group=log_group,
            environment={"TABLE_NAME": table.table_name, "SSM_PREFIX": SSM_PREFIX},
        )
        table.grant_read_write_data(fn)
        fn.add_to_role_policy(iam.PolicyStatement(
            actions=["ssm:GetParameter", "ssm:GetParameters"],
            resources=[self.format_arn(service="ssm", resource="parameter", resource_name=SSM_PREFIX.strip("/") + "/*")],
        ))

        api = apigw.HttpApi(self, "Api", create_default_stage=False)
        api.add_routes(path="/health", methods=[apigw.HttpMethod.GET], integration=integ.HttpLambdaIntegration("HealthInt", fn))
        stage = apigw.HttpStage(self, "Stage", http_api=api, stage_name="$default", auto_deploy=True, throttle=apigw.ThrottleSettings(**THROTTLE))

        budgets.CfnBudget(
            self, "MonthlyBudget",
            budget=budgets.CfnBudget.BudgetDataProperty(
                budget_type="COST", time_unit="MONTHLY", budget_name="yacayo-stack-monthly",
                budget_limit=budgets.CfnBudget.SpendProperty(amount=1, unit="USD"),
            ),
            notifications_with_subscribers=[
                budgets.CfnBudget.NotificationWithSubscribersProperty(
                    notification=budgets.CfnBudget.NotificationProperty(comparison_operator="GREATER_THAN", notification_type=kind, threshold=pct, threshold_type="PERCENTAGE"),
                    subscribers=[budgets.CfnBudget.SubscriberProperty(address=alert_email.value_as_string, subscription_type="EMAIL")],
                )
                for kind, pct in (("ACTUAL", 50), ("FORECASTED", 100))
            ],
        )

        cdk.CfnOutput(self, "ApiUrl", value=stage.url)
