---
"@guardian/cdk": minor
---

Automatically deduplicate identical S3 Files mounts (`CfnFileSystem`, `S3FilesRole`, mount target security group, and `CfnMountTarget`s) across `GuLoadBalancedAppExperimental` instances within the same `GuStack`, avoiding redundant ~5-minute mount target provisioning when deploying additional services.
