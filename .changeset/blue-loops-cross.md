---
"@guardian/cdk": patch
---

BREAKING CHANGE: `imageIdentifier` has been renamed to `imageDigest` to reflect that it only supports digests now and to be consistent with our other tooling.

GuLoadBalancedAppExperimental `imageDigest` prop now accepts either:

- A `string`: the image digest (e.g. `sha256:abc123`).
- `{ parameterized: true; name?: string; initial?: string }`: creates a `${name ?? ""}ImageDigest` CloudFormation `String` parameter (defaulting to `initial` if provided), so the image digest can be updated at deploy time without re-synthesising the template (for example when infrastructure and application code live in separate repositories).
