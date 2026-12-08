---
"@guardian/cdk": patch
---

Add support for replacing a managed instance capacity provider.

AWS recommend treating capacity providers as immutable:
https://docs.aws.amazon.com/AmazonECS/latest/developerguide/capacity-provider-managed-instances-best-practices.html.

In the future when a user needs to update their capacity provider they will need to raise 2 separate PRs.

Assuming that they start with:

```typescript
managedInstancesCapacityProviders: {
    activeProvider: {
        versionName: 'v1',
        instanceRequirements: {
            memoryMin: Size.mebibytes(2048),
            burstablePerformance: BurstablePerformance.REQUIRED,
            vCpuCountMin: 1,
            allowedInstanceTypes: ['t4g.*'],
        },
    },
}
```

They can swap to `t4g.medium`s only by deploying a change like this:

```typescript
managedInstancesCapacityProviders: {
    activeProvider: {
        versionName: 'v2',
        instanceRequirements: {
            memoryMin: Size.mebibytes(2048),
            burstablePerformance: BurstablePerformance.REQUIRED,
            vCpuCountMin: 1,
            allowedInstanceTypes: ['t4g.medium'],
        },
    },
    retainedProvider: {
        versionName: 'v1',
        instanceRequirements: {
            memoryMin: Size.mebibytes(2048),
            burstablePerformance: BurstablePerformance.REQUIRED,
            vCpuCountMin: 1,
            allowedInstanceTypes: ['t4g.*'],
        },
    },
},
```

And then tidy up the original capacity provider by deploying this change:

```typescript
managedInstancesCapacityProviders: {
    activeProvider: {
        versionName: 'v2',
        instanceRequirements: {
            memoryMin: Size.mebibytes(2048),
            burstablePerformance: BurstablePerformance.REQUIRED,
            vCpuCountMin: 1,
            allowedInstanceTypes: ['t4g.medium'],
        },
    },
},
```

### Existing users

This is a breaking change for existing users of `GuLoadBalancedAppExperimental`. In order to use the new pattern's API
without affecting the underlying infrastructure the active provider's `versionName` should be set to an empty string to
begin with.

For example:

```typescript
instancesRequirements: {
    memoryMin: Size.mebibytes(2048),
    burstablePerformance: BurstablePerformance.REQUIRED,
    vCpuCountMin: 1,
    allowedInstanceTypes: ['t4g.*'],
}
```

Becomes:

```typescript
managedInstancesCapacityProviders: {
    activeProvider: {
        versionName: '', // This should be set for all new stacks but we intentionally leave it empty for now to avoid a replacement
        instanceRequirements: {
            memoryMin: Size.mebibytes(2048),
            burstablePerformance: BurstablePerformance.REQUIRED,
            vCpuCountMin: 1,
            allowedInstanceTypes: ['t4g.*'],
        },
    },
}
```

