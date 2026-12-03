import aws_cdk as cdk

from stack import YaCayoStack

app = cdk.App()
# Environment-agnostic on purpose: no account id in the repo (public) nor in cdk.context.json.
YaCayoStack(app, "YaCayo")
app.synth()
