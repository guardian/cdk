---
"@guardian/cdk": patch
---

Ensure that managed instances permissions for ECS are removed only after ECS service is removed. This prevents deployment issues when deleting ECS infrastructure with Cloud Formation.
