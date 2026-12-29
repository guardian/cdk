---
"@guardian/cdk": minor
---

Scope stack-attached construct IDs in `GuLoadBalancedAppExperimental` to the `app` by default using `AppIdentity.addAppToStringEnd`, allowing multiple instances within the same `GuStack`. Note that this changes CloudFormation logical IDs for existing deployments.

Add optional `cluster` and `capacityProvider` props to `EcsProps` (and expose `ecsCluster` and `capacityProvider` on `GuLoadBalancedAppExperimental`) so multiple apps can attach to one shared `Cluster` and `ManagedInstancesCapacityProvider`. `managedInstancesCapacityProviders` is now optional when a shared `capacityProvider` is provided.

