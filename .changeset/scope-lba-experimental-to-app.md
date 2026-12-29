---
"@guardian/cdk": minor
---

Scope stack-attached construct IDs in `GuLoadBalancedAppExperimental` to the `app` by default using `AppIdentity.addAppToStringEnd`, allowing multiple instances within the same `GuStack`. Note that this changes CloudFormation logical IDs for existing deployments.
