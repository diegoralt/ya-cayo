import base64
import shutil
import tempfile
from pathlib import Path

import aws_cdk as cdk
from aws_cdk import aws_apigatewayv2 as apigw
from aws_cdk import aws_apigatewayv2_authorizers as authorizers
from aws_cdk import aws_apigatewayv2_integrations as integ
from aws_cdk import aws_budgets as budgets
from aws_cdk import aws_certificatemanager as acm
from aws_cdk import aws_cognito as cognito
from aws_cdk import aws_dynamodb as ddb
from aws_cdk import aws_iam as iam
from aws_cdk import aws_lambda as lambda_
from aws_cdk import aws_logs as logs
from aws_cdk import aws_scheduler as scheduler
from aws_cdk import aws_scheduler_targets as targets
from constructs import Construct

ROOT = Path(__file__).resolve().parent.parent
PAGES = ("cashier.html", "pay.html", "voice.js")  # backend/router.py serves exactly these; nothing else from public/


def lambda_package():
    """backend/*.py plus the three pages in public/: the package never carries tests, the repo or other files."""
    out = Path(tempfile.mkdtemp(prefix="yacayo-lambda-"))  # ponytail: ~70 KB per synth left in the OS temp dir; CDK copies it into cdk.out
    for f in (ROOT / "backend").glob("*.py"):
        shutil.copy2(f, out)
    (out / "public").mkdir()
    for n in PAGES:
        shutil.copy2(ROOT / "public" / n, out / "public")
    return str(out)
SSM_PREFIX = "/yacayo/"  # SecureString values are created by Diego outside CloudFormation (CFN cannot create them).
THROTTLE = {"rate_limit": 2, "burst_limit": 10}  # cost guard: bounds requests reaching Lambda (account cap: 10 concurrent).
# pey's webhook has its own buckets, so a flood of anonymous GETs on $default cannot starve it. Derived from THROTTLE: zeroing
# THROTTLE (emergency cut, infra/README.md) zeroes these too. Each route adds up to this much to the abuse worst case.
def webhook_throttle(t):
    return {"rate_limit": min(t["rate_limit"], 1), "burst_limit": min(t["burst_limit"], 5)}


WEBHOOK_THROTTLE = webhook_throttle(THROTTLE)
WEBHOOK_ROUTES = ("POST /webhook", "POST /webhook/{merchant}")
DOMAIN = "pey.drkingsia.com"  # DNS lives in Cloudflare (DNS only); Diego points the CNAME at the CnameTarget output.


def login_style():
    """The cashier's colors (public/cashier.html) on Cognito's sign-in pages; anything not set keeps Cognito's default."""
    # Direction B (indigo, same as the tokens in public/*.html). RGBA, 8 digits, no «#». Managed login has no font setting: its own typeface stays.
    ink, page, pink, dark_pink, white = "1e1b4bff", "f4f5fbff", "4538d6ff", "3328a8ff", "ffffffff"
    button = lambda color: {"backgroundColor": color, "textColor": white}
    return {
        "categories": {"global": {"colorSchemeMode": "LIGHT"}},
        "components": {
            "pageBackground": {"image": {"enabled": False}, "lightMode": {"color": page}},
            "form": {"logo": {"enabled": True}},
            "pageText": {"lightMode": {"headingColor": ink}},
            "primaryButton": {"lightMode": {"defaults": button(pink), "hover": button(dark_pink), "active": button(dark_pink)}},
        },
        "componentClasses": {"link": {"lightMode": {"defaults": {"textColor": dark_pink}, "hover": {"textColor": ink}}}},
    }


def email_html(title: str, lines: str) -> str:
    """Branded HTML body for Cognito emails: inline styles and a system font stack only (mail clients drop web fonts and <style>).
    `lines` keeps the placeholders ({username}, {####}) exactly as Cognito expects them."""
    return ('<div style="background:#f4f5fb;padding:24px 12px;font-family:-apple-system,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;color:#1e1b4b">'
            '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:24px;border:1px solid #dcdff0">'
            '<div style="font-size:20px;font-weight:800;color:#4538d6;margin-bottom:12px">✓ Ya Cayó</div>'
            f'<div style="font-size:18px;font-weight:700;margin-bottom:8px">{title}</div>'
            f'<div style="font-size:16px;line-height:1.5">{lines}</div></div></div>')


class YaCayoStack(cdk.Stack):
    def __init__(self, scope: Construct, id: str, **kw) -> None:
        super().__init__(scope, id, **kw)

        alert_email = cdk.CfnParameter(self, "AlertEmail", type="String", description="Budget alert email (passed at deploy time, never committed)")
        # No defaults: neither the holder's name nor the account's certificate ARN lives in the public repo.
        holder = cdk.CfnParameter(self, "HolderName", type="String", no_echo=True, min_length=1, description="Account holder shown to the payer")
        cert_arn = cdk.CfnParameter(self, "CertificateArn", type="String", allowed_pattern="arn:aws:acm:us-east-1:[0-9]{12}:certificate/[a-f0-9-]+",
                                    description="Issued ACM certificate for the custom domain, same region as the stack")

        # Provisioned (Diego, 2026-12-03): always-free covers 25 RCU/25 WCU per account; on-demand requests are billed.
        # ponytail: fixed capacity, no autoscaling (its CloudWatch alarms cost); transactional writes use 2x WCU.
        table = ddb.Table(
            self, "Table",
            partition_key=ddb.Attribute(name="pk", type=ddb.AttributeType.STRING),
            sort_key=ddb.Attribute(name="sk", type=ddb.AttributeType.STRING),
            billing_mode=ddb.BillingMode.PROVISIONED, read_capacity=10, write_capacity=10,
            time_to_live_attribute="ttl",
            point_in_time_recovery_specification=ddb.PointInTimeRecoverySpecification(point_in_time_recovery_enabled=True),
            deletion_protection=True,  # a direct delete-table is refused; `cdk destroy` still keeps it (RETAIN below)
            removal_policy=cdk.RemovalPolicy.RETAIN,  # money records survive `cdk destroy`; provisioned capacity bills hourly even idle (free only within 25/25 per account)
        )

        # Cashier sign-in. Accounts are created only by an administrator; Cognito's managed login does email + password
        # and recovery, in Spanish (`lang=es`, sent by the cashier page). ESSENTIALS (required by it): free up to 10k monthly users.
        users = cognito.UserPool(
            self, "Users", self_sign_up_enabled=False, sign_in_aliases=cognito.SignInAliases(email=True),
            auto_verify=cognito.AutoVerifiedAttrs(email=True), account_recovery=cognito.AccountRecovery.EMAIL_ONLY,
            feature_plan=cognito.FeaturePlan.ESSENTIALS, removal_policy=cdk.RemovalPolicy.RETAIN,
            user_invitation=cognito.UserInvitationConfig(
                email_subject="Tu acceso a la caja de Ya Cayó",
                email_body=email_html("Tu acceso a la caja", f"Entra en <a href=\"https://{DOMAIN}/\" style=\"color:#4538d6\">{DOMAIN}</a> con tu correo ({{username}}) y esta contraseña temporal: "
                                      "<b style=\"font-size:20px;letter-spacing:1px\">{####}</b><br>Al entrar te pedirá elegir una contraseña nueva.")),
            user_verification=cognito.UserVerificationConfig(  # also the password recovery code
                email_subject="Tu código de Ya Cayó", email_body=email_html("Tu código", "Tu código para la caja de Ya Cayó es <b style=\"font-size:24px;letter-spacing:2px\">{####}</b>")),
        )
        # Domain prefixes are global per region: a piece of the stack id keeps ours unique without the account id.
        suffix = cdk.Fn.select(0, cdk.Fn.split("-", cdk.Fn.select(2, cdk.Fn.split("/", self.stack_id))))
        login = users.add_domain("Login", cognito_domain=cognito.CognitoDomainOptions(domain_prefix=f"yacayo-{suffix}"),
                                 managed_login_version=cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN)
        home = f"https://{DOMAIN}/"  # the only callback: the execute-api URL cannot sign in
        web = users.add_client(
            "Web", generate_secret=False, prevent_user_existence_errors=True,
            access_token_validity=cdk.Duration.hours(12),  # one shift; the page keeps no refresh token
            o_auth=cognito.OAuthSettings(flows=cognito.OAuthFlows(authorization_code_grant=True),
                                         scopes=[cognito.OAuthScope.OPENID], callback_urls=[home], logout_urls=[home]),
        )
        # Without a style for the client, managed login serves an error page.
        cognito.CfnManagedLoginBranding(
            self, "LoginStyle", user_pool_id=users.user_pool_id, client_id=web.user_pool_client_id, settings=login_style(),
            assets=[cognito.CfnManagedLoginBranding.AssetTypeProperty(
                category="FORM_LOGO", color_mode="LIGHT", extension="SVG",
                bytes=base64.b64encode((ROOT / "infra" / "logo.svg").read_bytes()).decode())],
        )

        log_group = logs.LogGroup(self, "RouterLogs", retention=logs.RetentionDays.ONE_WEEK, removal_policy=cdk.RemovalPolicy.DESTROY)
        # One function for the HTTP API and the scheduled sweep (backend/router.py). Timeout under the 30 s HTTP API cap:
        # worst case is a pey create (15 s) or a read budget (8 s) plus one pey query (12 s).
        fn = lambda_.Function(
            self, "Router",
            runtime=lambda_.Runtime.PYTHON_3_13,
            architecture=lambda_.Architecture.ARM_64,
            handler="router.handler",
            code=lambda_.Code.from_asset(lambda_package()),
            memory_size=256,
            timeout=cdk.Duration.seconds(28),
            log_group=log_group,
            # CHARGE_MODE unset = 'test' ($0.01): the misconfiguration that moves the least money.
            # AGENT_*: not secrets (the key is /yacayo/openrouter-api-key in SSM; without it the agent uses rules).
            # Amounts in micro-USD: 200 reserved per call (a full 30-product catalog fits), 100000 (US$0.10) per 24 h.
            environment={"TABLE_NAME": table.table_name, "SSM_PREFIX": SSM_PREFIX, "AGENT_MODEL": "mistralai/mistral-nemo",
                         "AGENT_DAILY_BUDGET_MICROUSD": "100000", "AGENT_MAX_CALL_MICROUSD": "200",
                         "HOLDER_NAME": holder.value_as_string,
                         "COGNITO_URL": login.base_url(), "COGNITO_CLIENT_ID": web.user_pool_client_id},
        )
        table.grant_read_write_data(fn)
        # SecureString with the AWS managed key aws/ssm: no kms:Decrypt grant needed. Names: pey-api-key, webhook-secret; optional: store-secret, openrouter-api-key.
        fn.add_to_role_policy(iam.PolicyStatement(
            actions=["ssm:GetParameter", "ssm:GetParameters"],
            resources=[self.format_arn(service="ssm", resource="parameter", resource_name=SSM_PREFIX.strip("/") + "/*")],
        ))

        router = integ.HttpLambdaIntegration("RouterInt", fn)
        api = apigw.HttpApi(self, "Api", create_default_stage=False, default_integration=router)  # $default: the router owns 404s
        # Cashier API behind the JWT; the router also demands the claims, so $default cannot get around it.
        api.add_routes(path="/api/{proxy+}", methods=[apigw.HttpMethod.ANY], integration=router,
                       authorizer=authorizers.HttpUserPoolAuthorizer("Cashier", users, user_pool_clients=[web]))
        # Payer (token) and store (signature) have no user.
        api.add_routes(path="/api/payment/{token}", methods=[apigw.HttpMethod.GET], integration=router)
        api.add_routes(path="/api/store", methods=[apigw.HttpMethod.POST], integration=router)
        webhook_routes = api.add_routes(path="/webhook", methods=[apigw.HttpMethod.POST], integration=router)  # pey, signed; the router still verifies
        webhook_routes += api.add_routes(path="/webhook/{merchant}", methods=[apigw.HttpMethod.POST], integration=router)
        # Regional custom domain without mapping key (a key would prefix every path). The execute-api URL stays on: plugin and rollback use it.
        domain = apigw.DomainName(self, "Domain", domain_name=DOMAIN, certificate=acm.Certificate.from_certificate_arn(self, "Cert", cert_arn.value_as_string))
        stage = apigw.HttpStage(self, "Stage", http_api=api, stage_name="$default", auto_deploy=True, throttle=apigw.ThrottleSettings(**THROTTLE),
                                domain_mapping=apigw.DomainMappingOptions(domain_name=domain))
        # HttpStage has no per-route argument: set the CfnStage underneath. Plain dicts with CloudFormation's exact (PascalCase) names:
        # this property is an untyped map, so a RouteSettingsProperty would be emitted in camelCase and rejected.
        stage.node.default_child.route_settings = {
            r: {"ThrottlingRateLimit": WEBHOOK_THROTTLE["rate_limit"], "ThrottlingBurstLimit": WEBHOOK_THROTTLE["burst_limit"]}
            for r in WEBHOOK_ROUTES}
        # The stage's route settings name these routes: without this, CloudFormation updates both in parallel and the stage gets a 404.
        for route in webhook_routes:
            stage.node.add_dependency(route)

        # Polling backup for pey's webhook: sweep() reconciles up to SWEEP_CAP orders per run.
        # No retries: the next run 5 min later is the retry, so a failing pey never piles up invocations. Both layers:
        # the Scheduler's own retry policy and Lambda's async invoke retries (2 by default, the Scheduler invokes async).
        fn.configure_async_invoke(retry_attempts=0)
        scheduler.Schedule(
            self, "Sweep",
            schedule=scheduler.ScheduleExpression.rate(cdk.Duration.minutes(5)),
            target=targets.LambdaInvoke(fn, input=scheduler.ScheduleTargetInput.from_object({"action": "sweep"}), retry_attempts=0),
        )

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
        cdk.CfnOutput(self, "UserPoolId", value=users.user_pool_id)  # both read by scripts/merchant.py
        cdk.CfnOutput(self, "TableName", value=table.table_name)
        cdk.CfnOutput(self, "CnameTarget", value=domain.regional_domain_name)
