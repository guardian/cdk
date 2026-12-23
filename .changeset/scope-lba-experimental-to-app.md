---
"@guardian/cdk": minor
---

Add a mandatory `constructIdScope: "stack" | "app"` prop to `GuLoadBalancedAppExperimentalProps` so callers can keep existing stack-scoped CloudFormation logical IDs (`"stack"`) or scope construct IDs to the app (`"app"`) to run multiple instances in the same `GuStack`. Add an optional `policyIdPrefix` (default `"ECS"`) to `GuECSManagedInstanceRoleExperimental`.
