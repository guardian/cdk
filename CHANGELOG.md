# @guardian/cdk

## 67.4.0

### Minor Changes

- 05c0340: Allow calling code to amend the `GuLoadBalancedAppExperimental` volume list before synth, and document how to use.

## 67.3.5

### Patch Changes

- a3de99e: Restrict S3 config in `GuLoadBalancedAppExperimental` to direct read from the apps config prefix only.

## 67.3.4

### Patch Changes

- b4e4c65: Add support for replacing a managed instance capacity provider.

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

## 67.3.3

### Patch Changes

- 41ec3a2: Bump cross-spawn to resolve security vulnerability

## 67.3.2

### Patch Changes

- e03c319: Disable deterministic routing when GoogleAuth is enabled (GuLoadBalancedAppExperimental).

## 67.3.1

### Patch Changes

- 6968449: Ensure that managed instances permissions for ECS are removed only after ECS service is removed. This prevents deployment issues when deleting ECS infrastructure with Cloud Formation.

## 67.3.0

### Minor Changes

- 69188d4: Update GuLoadBalancedAppExperimental to accept an `additionalApplicationSecurityGroups` argument to allow users to specify additional security groups to add to either an EC2 ASG or ECS service, or both.

## 67.2.1

### Patch Changes

- 68b584b: Propagate all custom tags to managed EC2 instances (which are provisioned via GuLoadBalancedAppExperimental).
- bf77dd3: Update `GuLoadBalancedAppExperimental` to run the stock AWS for Fluent Bit image as its logging sidecar, instead of the Guardian-built `guardian/cdk/logging` image.

  The Guardian Fluent Bit configuration is now passed to the sidecar in environment variables and written to a writable volume mounted at `/tmp`. The sidecar no longer needs permission to pull from the `guardian/cdk/logging` ECR repository. The shipped log records are unchanged.

## 67.2.0

### Minor Changes

- cb3bec5: Switch to using ECS Managed Instances as the default and remove support for ECS Fargate in GuLoadBalancedAppExperimental.

## 67.1.0

### Minor Changes

- 3184698: Support running on ECS Managed Instances instead of Fargate.

### Patch Changes

- 0454a88: use aws ecr for devx-logs image

## 67.0.0

### Major Changes

- 096dd50: Mock the tracking tag value using NODE_ENV

  When `NODE_ENV=test` (set automatically by Jest), the `gu:cdk:version` tracking tag is `TEST`. Mocking is no longer needed.

  ## Migration
  1. Delete `jest.setup.js`.
  2. Remove `"./jest.setup.js"` from `setupFilesAfterEnv` in your Jest config (`jest.config.js` or `package.json`).
  3. Remove `!jest.setup.js` from `.gitignore`, if present.
  4. Ensure tests run with `NODE_ENV=test` (Jest does this by default), then update your snapshots (`npm test -- -u`).

  If everything has worked correctly you should not see any change to your snapshots.

### Minor Changes

- 3995734: New projects created with `npx @guardian/cdk@latest new` now use the built-in Node.js test runner instead of Jest.

  Existing projects are unaffected. To migrate an existing project:
  1. Remove the `jest`, `ts-jest` and `@types/jest` dependencies, the `jest` block in `package.json`, and any `jest.config.js`.
  2. Update the scripts in `package.json`:
     ```json
     "test": "NODE_ENV=test node --require ts-node/register --test \"lib/**/*.test.ts\"",
     "test-update": "NODE_ENV=test node --require ts-node/register --test --test-update-snapshots \"lib/**/*.test.ts\""
     ```
     `NODE_ENV=test` must be set, as the Node.js test runner does not set it (unlike Jest). GuCDK uses it to keep the `gu:cdk:version` tag static in snapshots.
  3. Update your tests to use `suite` and `test` from `node:test` in place of `describe` and `it`, and the test context's snapshot assertion in place of `toMatchSnapshot`:

     ```ts
     import { suite, test } from "node:test";

     suite("The MyStack stack", () => {
       test("matches the snapshot", (t) => {
         const app = new App();
         const stack = new MyStack(app, "MyStack", { stack: "my-stack", stage: "TEST" });
         const template = Template.fromStack(stack);
         t.assert.snapshot(template.toJSON());
       });
     });
     ```

  4. Delete the old Jest snapshots (`lib/__snapshots__`) and regenerate them with `npm run test-update`. Review the diff, as the snapshot file format differs.
  5. In `eslint.config.mjs`, remove `...guardian.configs.jest` and disable `@typescript-eslint/no-floating-promises` for test files:
     ```js
     {
       files: ["**/*.test.ts"],
       rules: {
         // node:test's `suite` and `test` return promises that the runner handles
         "@typescript-eslint/no-floating-promises": "off"
       },
     },
     ```

### Patch Changes

- 77b8260: Dependency updates

## 66.0.0

### Major Changes

- 9f5b036: Encrypt storage by default in `GuDatabaseInstance`.
  NOTE: This updates the [`StorageEncrypted` property](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-rds-dbinstance.html#cfn-rds-dbinstance-storageencrypted) of `AWS::RDS::DBInstance` resources, which is a replacement operation.

### Minor Changes

- ffedffb: Add `GuRepository` construct facilitating access to Central ECR

## 65.3.0

### Minor Changes

- 7fb9b51: Add the option for s3 mounts to the ecs deployment properties

## 65.2.0

### Minor Changes

- 1b39183: Update GitHubActionsRole to add StringEquals STS Condition

### Patch Changes

- d0da032: Validate `GuLoadBalancedAppExperimental` weighting configuration: if a target is set to receive traffic, ensure it has some compute.

## 65.1.1

### Patch Changes

- d81f193: Add optional `allowS3Sync` boolean (default `false`) to `GuLoadBalancedAppExperimental` pattern to add permissions necessary to use `aws s3 sync` in EC2 user-data blocks.

## 65.1.0

### Minor Changes

- d346a17: Update `GuLoadBalancedAppExperimental` to make the FireLens log driver accessible.
  This allows clients to use it to ship the logs of their additional sidecars to Central ELK.
  For example:

  ```ts
  const app = new GuLoadBalancedAppExperimental();

  if (app.ecsService) {
    const { taskDefinition } = app.ecsService;

    if (!app.fireLensLogDriver) {
      throw new Error("Unable to re-use FireLens log driver"); // This should not happen!
    }

    const fireLensLogDriver = app.fireLensLogDriver;

    taskDefinition.addContainer("aws-otel-collector", {
      image: ContainerImage.fromRegistry(
        "public.ecr.aws/aws-observability/aws-otel-collector@sha256:90b3180c21acb9497110480371a413ed91f2836077f8a8fb4507b019d3c481c0",
      ),
      command: ["--config=/etc/ecs/ecs-default-config.yaml"],
      logging: fireLensLogDriver,
    });
  }
  ```

## 65.0.0

### Major Changes

- a0ec968: BREAKING CHANGE: `GuDeveloperPolicyExperimental` has been promoted to stable and renamed `GuDeveloperPolicy`

  Example usage:

  ```ts
  // Before
  import { GuDeveloperPolicyExperimental } from "@guardian/cdk/lib/experimental/constructs/iam/policies";
  new GuDeveloperPolicyExperimental(this, "ExampleDeveloperPolicy", {
    grantId: "ExamplePolicy",
    friendlyName: "An example policy",
    statements: [
      /* ... */
    ],
  });

  // After
  import { GuDeveloperPolicy } from "@guardian/cdk/iam/policies";
  new GuDeveloperPolicy(this, "ExampleDeveloperPolicy", {
    grantId: "ExamplePolicy",
    friendlyName: "An example policy",
    statements: [
      /* ... */
    ],
  });
  ```

## 64.7.0

### Minor Changes

- f575ccb: Add support for ECS scaling using CPU Utilisation as a target metric to GuLoadBalancedAppExperimental.

### Patch Changes

- 91c8351: Update js-yaml dependency

## 64.6.0

### Minor Changes

- 8bd5641: Pull images from the Artifacts AWS account within `GuLoadBalancedAppExperimental`.

## 64.5.1

### Patch Changes

- 4bef089: Bump brace-expansion to resolve high severity alert.

## 64.5.0

### Minor Changes

- 7ebce5d: Sets containerInsights to enhanced and adds monitoring settings as default for ECS

## 64.4.0

### Minor Changes

- 140f1f5: Explicitly configure ECS tasks in `GuLoadBalancedAppExperimental` to use ARM64 (Graviton) and Linux.
  This configuration matches our EC2 workloads.

### Patch Changes

- b3108b1: Bump js-yaml from 4.3.0 to 4.3.1

## 64.3.0

### Minor Changes

- b13cdba: Changes the stem of the logical ID for the target group created for ECS in the `GuLoadBalancedAppExperimental` pattern. This results in a more a slightly more human-readable name.

  For example, say we have a CloudFormation stack called `deploy-CODE-cdk-playground`, previously the target group name would be `deploy-EcsTar-123456123456`, now it will be `deploy-Cdkpl-123456123456`.

  NOTE: As this is a change to an experimental pattern, it is not considered a breaking change even though it results in recreating a [stateful resource](../docs/stateful-resources.md).

### Patch Changes

- 51bb82e: Update aws-cdk to ^2.1135.0, aws-cdk-lib to ^2.263.0, constructs to ^10.8.1
- b5ef901: Fix `new` command so generated projects pass their own lint check. The `eslint --fix` step passed `"lib/** bin/**"` as a single argument to `spawn` (with `shell: false`), so the globs never matched and no autofix ran. The globs are now passed as separate arguments. Additionally, generated import statements now place Node built-in modules (e.g. `path`) before third-party imports to satisfy the `import/order` rule.

## 64.2.0

### Minor Changes

- ef75d0c: Add STACK, STAGE, APP environment variables to default container of ECS cluster provisioned by `GuLoadBalancedAppExperimental`.

### Patch Changes

- 0a25fcf: Update js-yaml from 4.1.1 to 4.3.0
- 4a85881: Explicitly add the `App` tag to all resources created by `GuLoadBalancedAppExperimental`. Namely, `App` is added to:
  - `AWS::ECS::Cluster`
  - `AWS::ECS::TaskDefinition`
  - `AWS::ECS::Service`

  Previously, these resources implicitly inherited the `App` tag of the parent CloudFormation stack.
  The CloudFormation's `App` tag is implicitly set by Riff-Raff via the contents of the `riff-raff.yaml` configuration.

## 64.1.0

### Minor Changes

- c038df4: Adds deterministic routing rules for EC2 to ECS migrations.

  Allow callers to force a request to a specific target group
  using an HTTP header rather than relying on the default weighted routing.

  Example usage:

  ```
  curl -i -H 'X-Gu-Target-Group: ecs' https://cdk-playground.code.dev-gutools.co.uk
  ```

## 64.0.0

### Major Changes

- d880b52: Implement `GuParameterStoreReadPolicy` as a singleton to support `GuLoadBalancedAppExperimental` instantiating it once for the EC2 app and once for the ECS app.
  The result is a single `AWS::IAM::Policy` resource in the CloudFormation template, which is attached to both the EC2 and ECS roles, keeping the diff small.

  A [GitHub search](https://github.com/search?q=org%3Aguardian+GuParameterStoreReadPolicy+NOT+repo%3Aguardian%2Fcdk++NOT+is%3Aarchived&type=code) shows `GuParameterStoreReadPolicy` is never directly instantiated by clients.

- 348cc70: Removes the `roleConfiguration` property when instantiating a `GuEc2App` or `GuLoadBalancedAppExperimental` in favour of declaring `additionalPolicies` as a top level property.
  As a consequence, it is no longer possible to opt-out of log shipping with `withoutLogShipping`; the IAM Policy will always grant PutRecord to the account's logging Kinesis stream.

  To migrate, remove the `roleConfiguration` property and move any policies declared in `roleConfiguration.additionalPolicies` to the top level `additionalPolicies` property:

  ```ts
  // Before
  new GuEc2App(this, {
    // other props
    roleConfiguration: {
      additionalPolicies: [
        new GuAllowPolicy(this, "AllowPolicyCloudwatchLogs", {
          actions: ["cloudwatch:*", "logs:*"],
          resources: ["*"],
        }),
        new GuAllowPolicy(this, "AllowPolicyDescribeDecryptKms", {
          actions: ["kms:Decrypt", "kms:DescribeKey"],
          resources: [`arn:aws:kms:${region}:${account}:FrontendConfigKey`],
        }),
      ],
    },
  });

  // After
  new GuEc2App(this, {
    // other props
    additionalPolicies: [
      new GuAllowPolicy(this, "AllowPolicyCloudwatchLogs", {
        actions: ["cloudwatch:*", "logs:*"],
        resources: ["*"],
      }),
      new GuAllowPolicy(this, "AllowPolicyDescribeDecryptKms", {
        actions: ["kms:Decrypt", "kms:DescribeKey"],
        resources: [`arn:aws:kms:${region}:${account}:FrontendConfigKey`],
      }),
    ],
  });
  ```

  A [GitHub search](https://github.com/search?q=org%3Aguardian+withoutLogShipping+NOT+repo%3Aguardian%2Fcdk++NOT+is%3Aarchived+NOT+repo%3Aguardian%2Faws-account-setup&type=code)
  shows the `withoutLogShipping` property is never set by clients when instantiating a `GuEc2App` or `GuLoadBalancedAppExperimental`.

### Minor Changes

- b97db0e: Apply `additionalPolicies` to ECS task role created for `GuLoadBalancedAppExperimental` so the ECS task role inherits any custom permissions needed to run the application.
  These are already applied to the EC2 instance role.

## 63.6.2

### Patch Changes

- 96faca2: Adjust validation of `targetGroupWeights` property in `GuLoadBalancedAppExperimental`.

  Previously, we asserted the sum total weight was 999. From the [AWS docs](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-elasticloadbalancingv2-listener-targetgrouptuple.html), each ALB target group weight must be between 0 and 999.
  From there, AWS will work out the percentage of traffic to send to each target group.

  This creates a simpler interface as, for example, to route 1% of traffic to ECS we can:

  ```ts
  targetGroupWeights: {
    ecs: 1,
    ec2: 99
  }
  ```

## 63.6.1

### Patch Changes

- 1486ada: Adds s3:AbortMultipartUpload to GuFastlyLogsIamRole

## 63.6.0

### Minor Changes

- 67017ed: Support pulling images across accounts

  Currently, we have a central ECR registry in the DeployTools account.
  This change updates how we reference an image, by using the ARN of the registry to support running an ECS service in another account.

## 63.5.1

### Patch Changes

- 636aad0: fix(ecs): Apply custom healthcheck settings to ECS target group too

## 63.5.0

### Minor Changes

- 991eed0: Add support for EC2 versioned deployments to GuLoadBalancedAppExperimental

## 63.4.0

### Minor Changes

- 6471e19: Add new GuLoadBalancedAppExperimental pattern which supports EC2 and/or ECS

## 63.3.1

### Patch Changes

- b656328: Correct Riff-Raff project tag key to match the one previously introduced in https://github.com/guardian/riff-raff/pull/1374/changes: `gu:riff-raff:project`.

## 63.3.0

### Minor Changes

- a7726ad: Add a comment to generated `riff-raff.yaml` files for additional clarity.

## 63.2.1

### Patch Changes

- d2f2a3a: Update `@aws-sdk/*` dependencies.

## 63.2.0

### Minor Changes

- ac2348e: Fix warnings around childProcess.spawn and shell: true.

### Patch Changes

- bc0f9b8: Bump the Cognito auth lambda runtime from `PROVIDED_AL2` (deprecated) to `PROVIDED_AL2023` in the `GuEc2App` pattern.
  No client changes needed.

## 63.1.0

### Minor Changes

- 3b98fea: Minor improvements to the GuDeveloperPolicy class to make it more intuitive for users.
  - path includes source repo name to help map the policy back from AWS to its source codebase.
  - path includes stack and stage as we have nowhere else to find it and this can help with identification.
  - friendlyName is now a required attribute that maps to the managed policy's description.
  - The policy must have at least one statement.
  - permission attribute is now called grantId to match with the corresponding Janus structure.

## 63.0.1

### Patch Changes

- 1ff04c8: Introduce a withoutPolicyChecks flag to GuDeveloperPolicy properties so that the check can be turned off.

  Provide instructions for use of that flag in the "overbroad" action/resource error text.

  This enables teams to use fully wildcarded actions and resources when needed, but also provides information in
  cloudformation metadata to allow us to track the usage of that switch in order to study how often this is
  needed.

## 63.0.0

### Major Changes

- c6e30e1: Support generating multiple `riff-raff.yaml` files. To do this, set the `riffRaffProjectName` property of a `GuStack`.
  This is helpful in a few scenarios, for example if you have a singleton (INFRA) stack, and CODE/PROD application stacks.

  In the following, two files will be produced:
  - `/path/to/cdk.out/deploy::core-infra/riff-raff.yaml`
  - `/path/to/cdk.out/deploy::my-app/riff-raff.yaml`

  ```ts
  class MyCoreInfraStack extends GuStack {}
  class MyApplicationStack extends GuStack {}

  new MyCoreInfraStack(app, "MyCoreInfra", {
    stack: "deploy",
    stage: "INFRA",
    env: { region: "eu-west-1" },
    riffRaffProjectName: "deploy::core-infra",
  });

  new MyApplicationStack(app, "MyApp-CODE", {
    stack: "deploy",
    stage: "CODE",
    env: { region: "eu-west-1" },
    riffRaffProjectName: "deploy::my-app",
  });

  new MyApplicationStack(app, "MyApp-PROD", {
    stack: "deploy",
    stage: "PROD",
    env: { region: "eu-west-1" },
    riffRaffProjectName: "deploy::my-app",
  });
  ```

  BREAKING CHANGE: Within `RiffRaffYamlFile` the `riffRaffYaml` property has been removed.
  NOTE: If you're using `GuRoot`, this change should not impact you.

  To migrate, use the `configuration` property:

  ```ts
  // BEFORE
  const app = new App();
  const riffRaff = new RiffRaffYamlFile(app);
  const deployments = riffRaff.riffRaffYaml.deployments;

  const myStack = new MyStack(app, "my-stack", {
    stack: "playground",
    stage: "PROD",
    env: { region: "eu-west-1" },
    riffRaffProjectName: "playground::my-stack",
  });

  deployments.set("additional-deployment", {
    type: "aws-s3",
    ...
  });

  // AFTER
  const app = new App();
  const riffRaff = new RiffRaffYamlFile(app);
  const { configuration } = riffRaff;

  configuration.get("playground::my-stack")?.deployments.set("additional-deployment", {
    type: "aws-s3",
    ...
  });
  ```

### Minor Changes

- 59367ec: Add optional `riffRaffProjectName` property to `GuStackProps` representing the name of the Riff-Raff project used to deploy these resources.
  If provided, it is used as the value of the `gu:riff-raff-project` tag on all resources.

  See also https://github.com/guardian/riffraff-platform.

### Patch Changes

- a02c318: Correctly validate stack existence when instantiating a `RiffRaffYamlFile` to generate `riff-raff.yaml`.

  Given the below set of stacks, an `Error` will now be thrown as there is a missing instance of `MyDatabaseStack` for `CODE`.

  ```typescript
  new MyApplicationStack(app, "App-CODE-deploy", {
    env: {
      region: "eu-west-1",
    },
    stack: "deploy",
    stage: "CODE",
  });
  new MyApplicationStack(app, "App-PROD-deploy", {
    env: {
      region: "eu-west-1",
    },
    stack: "deploy",
    stage: "PROD",
  });

  new MyDatabaseStack(app, "Database-PROD-deploy", {
    env: {
      region: "eu-west-1",
    },
    stack: "deploy",
    stage: "PROD",
  });
  ```

  Previously, the validation would incorrectly pass.

  <details><summary>Invalid `riff-raff.yaml`</summary>
  <p>

  ```yaml
  allowedStages:
    - CODE
    - PROD
  deployments:
    cfn-eu-west-1-deploy-my-application-stack:
      type: cloud-formation
      regions:
        - eu-west-1
      stacks:
        - deploy
      app: my-application-stack
      contentDirectory: /private/var/folders/0_/pvjwppsx5cl19t4n6_rmm_y80000gp/T/cdk.out9xIUJu
      parameters:
        templateStagePaths:
          CODE: App-CODE-deploy.template.json
          PROD: App-PROD-deploy.template.json
    cfn-eu-west-1-deploy-my-database-stack:
      type: cloud-formation
      regions:
        - eu-west-1
      stacks:
        - deploy
      app: my-database-stack
      contentDirectory: /private/var/folders/0_/pvjwppsx5cl19t4n6_rmm_y80000gp/T/cdk.out9xIUJu
      parameters:
        templateStagePaths:
          PROD: Database-PROD-deploy.template.json
  ```

  </p>
  </details>

## 62.6.1

### Patch Changes

- 0f9611e: Correctly add `minInstancesInServiceParameters` to a generated `riff-raff.yaml` file.

  The following experimental classes have an API change:
  - `GuAutoScalingRollingUpdateTimeoutExperimental`
  - `GuHorizontallyScalingDeploymentPropertiesExperimental`

  Specifically, they are no longer implemented as singletons. This means they're now instantiated differently:

  ```typescript
  declare const stack: GuStack;

  // Before
  Aspects.of(stack).add(GuAutoScalingRollingUpdateTimeoutExperimental.getInstance(stack));
  Aspects.of(stack).add(GuHorizontallyScalingDeploymentPropertiesExperimental.getInstance(stack));

  // Now
  Aspects.of(stack).add(new GuAutoScalingRollingUpdateTimeoutExperimental());
  Aspects.of(stack).add(new GuHorizontallyScalingDeploymentPropertiesExperimental());
  ```

  NOTE: It is important to instantiate `GuAutoScalingRollingUpdateTimeoutExperimental` only once per `GuStack` to avoid incorrectly updating resources multiple times.
  To do this, either instantiate it in the constructor of your `GuStack`. Alternatively, check if it is present in the stack's aspects before adding it:

  ```typescript
  declare const stack: GuStack;

  const allAspects = Aspects.of(stack).all;

  const maybeRollingUpdateTimeoutAspect = allAspects.find(
    (_) => _ instanceof GuAutoScalingRollingUpdateTimeoutExperimental,
  );
  if (!maybeRollingUpdateTimeoutAspect) {
    Aspects.of(stack).add(new GuAutoScalingRollingUpdateTimeoutExperimental());
  }
  ```

## 62.6.0

### Minor Changes

- 87b8f74: Remove redundant GuJanusAssumableRole now that it has been superseded by GuDeveloperPolicy. In principle a breaking change but this role is not in use anywhere so there needs to be no change to consuming code.

### Patch Changes

- 4c43c08: Update `fast-xml-parser` and `@aws-sdk/xml-builder` transitive dependencies to address security vulnerabilities (CVE-2026-33036).

## 62.5.4

### Patch Changes

- d41f682: Add Aspects and Annotations to Developer Policy: Aspects and Annotations provide a mechanism for additional validation or classes. In our Gu Developer Policy objects we do not want any wildcarded actions or resources; all of these should be as tightly scoped as possible.
- 9111df3: Developer Policy has been updated to
  - enforce reasonable checks that the allow policies do not provide overly wildcarded actions or resources.
  - Remove the use of GuAllow and GuDeny, as they do not offer sufficient benefit for maintenance cost.

  Developer Policy remains "experimental" pending some real world usage testing, but is not expected to change structure again.

## 62.5.3

### Patch Changes

- c573651: Update aws-cdk to ^2.1110.0, aws-cdk-lib to ^2.241.0, constructs to ^10.5.1

## 62.5.2

### Patch Changes

- b2f227f: Updating `@aws-sdk/*` dependencies.

## 62.5.1

### Patch Changes

- 6c73caa: Update aws-cdk to ^2.1108.0, aws-cdk-lib to ^2.241.0, constructs to ^10.5.1

## 62.5.0

### Minor Changes

- 6a41012: Remove dependency `@oclif/core`.

  We were using `@oclif/core` to create a spinner with the new project CLI. See https://github.com/oclif/core/tree/main/src/ux#action.
  We currently have some open vulnerabilities with `minimatch`, which `@oclif/core` adds transitively.
  This change removes `@oclif/core` in favour of `console.log` statements.

## 62.4.0

### Minor Changes

- 62c6674: Add a class for safe instantiation of managed policies with a specific structure of path
  which enables them to be discoverable.

  This enables teams to define sets of permissions which are re-usable and can be used to
  create credentials suitable to approach a given workload, consistent with the Principle
  of Least Privilege. This is preferred to existing workflows where a wide-ranging
  developer role is used.

  These can be reused in multiple locations, so, for example, an EC2 instance can be given
  a specific set of permissions which are also identically available for a support task.
  Changing one would then change the other, ensuring encapsulation of requirements in a
  single place.

## 62.3.5

### Patch Changes

- abf37bc: Update aws-cdk to ^2.1107.0, aws-cdk-lib to ^2.240.0, constructs to ^10.5.1
- f0c4165: Update dependencies to resolve security vulnerability CVE-2026-26996.
- 4baf9ed: Update dependencies to resolve security vulnerability CVE-2026-26278.

## 62.3.4

### Patch Changes

- 7d08810: Remove unnecessary npm script from new project template

## 62.3.3

### Patch Changes

- 7ad7ff0: Update aws-cdk to ^2.1105.0, aws-cdk-lib to ^2.238.0, constructs to ^10.4.5

## 62.3.2

### Patch Changes

- c35e7db: Add the option to create a WAF parameter to GuEc2App.

  Various projects use WAF to protect their load balancer. This is implemented by an SSM Parameter which is picked up by WAF configuration.

  Rather than have multiple projects create the param, it is now possible to simply mark the GuEc2App as WAF enabled, and the param will be created with a standard format.

## 62.3.1

### Patch Changes

- 0bcd45c: Update aws-cdk to ^2.1100.3, aws-cdk-lib to ^2.234.1, constructs to ^10.4.4

## 62.3.0

### Minor Changes

- 9d4a1d6: Move discoverability of GuJanusAssumableRole from tag to path

### Patch Changes

- 4ad1bc1: Adds an Owner tag for the auth-lambda, so that teams auditing their Lambda functions can more easily understand who is responsible for maintaining this Lambda.

  This Lambda is maintained by DevX as part of https://github.com/guardian/cognito-auth-lambdas.

  If your EC2 application uses the `googleAuth` feature then you will need to update your snapshots to accept this change.

## 62.2.1

### Patch Changes

- 438089b: Update aws-cdk to ^2.1033.0, aws-cdk-lib to ^2.232.1, constructs to ^10.4.3

## 62.2.0

### Minor Changes

- c49c7a0: Add GuJanusAssumableRole construct

## 62.1.3

### Patch Changes

- 7c25920: Downgrade `@guardian/eslint-config` to v12.0.0 to remove `react` transitive dependency.

## 62.1.2

### Patch Changes

- f1fd01b: The new deployment mechanism (`GuEc2AppExperimental`) now suspends some additional ASG processes:

  `AZRebalance`
  `InstanceRefresh`
  `ReplaceUnhealthy`
  `ScheduledActions`
  `HealthCheck`

  https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-suspend-resume-processes.html#process-types

  This follows a recommendation from AWS and should make deployments (and rollbacks) more reliable:
  https://repost.aws/knowledge-center/auto-scaling-group-rolling-updates

## 62.1.1

### Patch Changes

- d0ad2ec: no-op

  This is a no-op release to test migration to [NPM trusted publishing](https://docs.npmjs.com/trusted-publishers).

## 62.1.0

### Minor Changes

- a335873: Upgrade aws sdk to v3

## 62.0.1

### Patch Changes

- 810a08a: Update aws-cdk to ^2.1030.0, aws-cdk-lib to ^2.219.0, constructs to ^10.4.2

## 62.0.0

### Major Changes

- 12be0e5: Access logging for Application Load Balancers (ALBs) is now enabled by default.

  [Application Load Balancer (ALB) access logs](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-access-logs.html) describe, in detail, each request processed by a load balancer, including request paths and status codes.
  They are helpful during incident response and are now enabled by default.

  Previously users of the `GuEc2App`, `GuNodeApp`, `GuPlayApp `, `GuPlayWorkerApp` and `GuEc2AppExperimental` patterns could opt-in to this logging via the `accessLogging` property and configure the S3 prefix.

  This property is now removed and replaced with a new optional boolean property `withAccessLogging` which defaults to `true`.
  - When `true` the ALB will have access logs enabled, configured to write to the account's S3 bucket using a specific prefix for compatibility with the `gucdk_access_logs` database created in Athena via https://github.com/guardian/aws-account-setup.
  - When `false` the [`access_logs.s3.enabled` attribute](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-elasticloadbalancingv2-loadbalancer-loadbalancerattribute.html) is now explicitly set to `false`.

  A `withAccessLogging` property is also added to the `GuApplicationLoadBalancer` construct, with the same behaviour.

  NOTE: This feature requires a region to be set at the `GuStack` level, else the following error will be thrown:

  > ValidationError: Region is required to enable ELBv2 access logging

  Here's an example of how to set the region:

  ```typescript
  class MyStack extends GuStack {
    constructor(scope: App, id: string, props: GuStackProps) {
      super(scope, id, props);
    }
  }

  const stackInstance = new MyStack(app, "MyStack", {
    env: {
      region: "eu-west-1",
    },
  });
  ```

  There are three cost areas to this feature:
  - Writing to S3.

    AWS absorbs these costs.

  - S3 data storage.

    This cost will vary depending on the volume of traffic received; more traffic, more logs. To somewhat mitigate this, the target S3 bucket has already been configured to retain logs for 14 days.

  - Reading from S3 using Athena.

    This cost will vary depending on the volume of logs queried.

## 61.11.1

### Patch Changes

- ce55193: Update aws-cdk to ^2.1029.1, aws-cdk-lib to ^2.214.0, constructs to ^10.4.2

## 61.11.0

### Minor Changes

- 44adc37: feat(experimental-ec2-pattern): Echo RiffRaffDeploymentId in user-data

  This change adds a new CloudFormation parameter, `RiffRaffDeploymentId`, to be set by Riff-Raff during deployment (see guardian/riff-raff#1469).
  This parameter is echoed out in the user-data. This means a redeployment of the same build creates a CloudFormation changeset with a new launch template.
  Consequently, the running EC2 instances are cycled. This means scheduled deployments are possible.

### Patch Changes

- 838492c: Update aws-cdk to ^2.1018.0, aws-cdk-lib to ^2.200.1, constructs to ^10.4.2
- 1e87504: Remove lodash dependencies
- 848d54f: Remove unused `RegexPattern.S3ARN`.

  The regex isn't used (other than within tests of this repository), so we can safely remove it.

## 61.10.1

### Patch Changes

- 0b264a3: Fix resource property of guard duty IAM role for ECS task pattern

## 61.10.0

### Minor Changes

- 9db50ef: Add required permissions to GuEcsTask pattern for guard duty sidecar container

### Patch Changes

- 6c611c8: Broaden CDK peer dependency ranges to allow any aws-cdk/construct version provided more recent than the specified version

## 61.9.0

### Minor Changes

- 339c2e9: Improves the safety of the new deployment mechanism for services which scale horizontally.

  As part of this the `default` and `maxValue` properties of the `MinInstancesInServiceFor<app>` parameter (which is used by Riff-Raff) have been removed.

### Patch Changes

- 888d5e2: Update aws-cdk to 2.1018.0, aws-cdk-lib to 2.200.1, constructs to 10.4.2

## 61.8.2

### Patch Changes

- 1336b63: Update import path of `ContainerInsights`.

## 61.8.1

### Patch Changes

- 2ec1d32: chore(deps): bump `codemaker` from 1.111.0 to 1.112.0

## 61.8.0

### Minor Changes

- 0cc9129: Addition of [slow start mode](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html#slow-start-mode) support for `GuEc2AppExperimental`.

  We recommend enabling this setting if you run a high-traffic service, particularly if it is JVM-based.

## 61.7.0

### Minor Changes

- d1ee03a: feat(GuEc2App): Replace `enabledDetailedInstanceMonitoring` optional property with mandatory `instanceMetricGranularity` property

  Specifying how an ASG service should be monitored is now explicitly required.
  When detailed monitoring is enabled, EC2 metrics are produced at a higher granularity of one minute (default is five minutes).
  This should allow for earlier horizontal scaling and provide more detail during incident triage.

  This change will cost roughly $3 per instance per month.
  We'd recommend using detailed monitoring for production environments.

  See also:
  - https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/manage-detailed-monitoring.html
  - https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/viewing_metrics_with_cloudwatch.html

## 61.6.0

### Minor Changes

- 50d5978: Addition of new experimental deployment mechanism support for MAPI.

## 61.5.2

### Patch Changes

- 515e00e: Update aws-cdk to 2.1014.0, aws-cdk-lib to 2.195.0, constructs to 10.4.2

## 61.5.1

### Patch Changes

- 34c96ee: fix(GuEcsTaskProps): Change type of `containerInsights` property from `boolean` to `ContainerInsights`.

  This enables support of enhanced ECS monitoring and addresses an AWS CDK deprecation warning.

## 61.5.0

### Minor Changes

Removes `GuWazuhAccess` security group as Wazuh has been deprecated (#2561).

This change will remove a resource of logical ID `WazuhSecurityGroup` from stacks that use a `GuAutoScalingGroup`.
The snapshot diff will include the removal of the following resource:

```json
{
  "Resources": {
    "WazuhSecurityGroup": {
      "Properties": {
        "GroupDescription": "Allow outbound traffic from wazuh agent to manager",
        "SecurityGroupEgress": [
          {
            "CidrIp": "0.0.0.0/0",
            "Description": "Wazuh event logging",
            "FromPort": 1514,
            "IpProtocol": "tcp",
            "ToPort": 1514
          },
          {
            "CidrIp": "0.0.0.0/0",
            "Description": "Wazuh agent registration",
            "FromPort": 1515,
            "IpProtocol": "tcp",
            "ToPort": 1515
          }
        ],
        "Type": "AWS::EC2::SecurityGroup"
      }
    }
  }
}
```

#### How to update to this version

This version of `@guardian/cdk` detaches the `WazuhSecurityGroup` security group from any autoscaling group and deletes it in one step.
When using [Riff-Raff's autoscaling deployment type](https://riffraff.gutools.co.uk/docs/magenta-lib/types#autoscaling), upgrading needs to be performed in two steps, across two independent pull requests.
If we do not, Riff-Raff will fail with an error similar to:

> WazuhSecurityGroup(AWS::EC2::SecurityGroup}: DELETE_FAILED resource sg-1234 has a dependent object (Service: Ec2, Status Code: 400) (SDK Attempt Count: 1)

1. For the first pull request, we'll detach the `WazuhSecurityGroup` security group from the autoscaling group.

   In this step, we detach the `WazuhSecurityGroup` security group from the autoscaling group by upgrading to v61.5.0
   and temporarily recreate `WazuhSecurityGroup` as a resource in the CloudFormation stack:

   ```ts
   declare const myApp: GuEc2App;

   const { vpc } = myApp;

   // A temporary security group with a fixed logical ID, replicating the one removed from GuCDK v61.5.0.
   const tempSecurityGroup = new SecurityGroup(this, "WazuhSecurityGroup", {
     vpc,
     // Must keep the same description, else CloudFormation will try to replace the security group
     // See https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-resource-ec2-securitygroup.html#cfn-ec2-securitygroup-groupdescription.
     description: "Allow outbound traffic from wazuh agent to manager",
   });
   this.overrideLogicalId(tempSecurityGroup, {
     logicalId: "WazuhSecurityGroup",
     reason: "Part one of updating to GuCDK 61.5.0+ whilst using Riff-Raff's ASG deployment type",
   });
   ```

2. For the second pull request, we'll remove the `WazuhSecurityGroup` security group.

   Now that the security group is unused, we can remove it from the stack by deleting the `tempSecurityGroup` variable created above.

> [!NOTE]
>
> - We've opted against issuing a release for each of these steps as most projects upgrade to the latest version.
> - The new deployment mechanism offered by `GuEc2AppExperimental` does not need this workaround as CloudFormation works out the dependency tree itself.

## 61.4.0

### Minor Changes

- 0426904: Removal of the `withoutImdsv2` property from `GuEc2App` and `GuAutoScalingGroup`.
  When this property was set to `true`, launched instances would not meet the [FSBP EC2.8 control](https://docs.aws.amazon.com/securityhub/latest/userguide/ec2-controls.html#ec2-8).

  Removing this property as a signal that GuCDK will follow FSBP controls by default.

  If for whatever reason you need to disable IMDSv2, you can do so via an [escape hatch](https://docs.aws.amazon.com/cdk/v2/guide/cfn_layer.html):

  ```typescript
  import { CfnLaunchTemplate } from "aws-cdk-lib/aws-ec2";

  declare const asg: GuAutoScalingGroup;

  const launchTemplate = asg.instanceLaunchTemplate.node.defaultChild as CfnLaunchTemplate;

  // Set the value to "optional", allowing IMDSv1 and IMDSv2.
  // See https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-properties-ec2-launchtemplate-metadataoptions.html#cfn-ec2-launchtemplate-metadataoptions-httptokens.
  launchTemplate.addPropertyOverride("LaunchTemplateData.MetadataOptions.HttpTokens", "optional");

  // Or remove the property entirely.
  launchTemplate.addPropertyDeletionOverride("LaunchTemplateData.MetadataOptions.HttpTokens");
  ```

## 61.3.4

### Patch Changes

- 3851bd2: Upgrade to ESLint 9.x and @guardian/eslint-config

  ## Upgrade Guide
  1. Update required dependencies

  ```bash
  # NPM
  npm uninstall @guardian/eslint-config-typescript --save-dev
  npm install eslint@^9.24.0 --save-dev
  npm install @guardian/eslint-config@^11.0.0 --save-dev

  # Or YARN
  yarn remove @guardian/eslint-config-typescript --dev
  yarn add eslint@^9.24.0 --dev
  yarn add @guardian/eslint-config@^11.0.0 --dev
  ```

  2. Switch to using a flat [eslint config](https://eslint.org/docs/latest/use/configure/migration-guide)

  A lot of the config that we used to define is now available by default in the shared` @guardian/eslint-config` library.

  ```bash
  # Remove deprecated .eslintrc config
  rm .eslintrc

  # Replace with newer eslint.config.mjs
  # Most config options we want are enabled by default now in `@guardian/eslint-config` so we can
  # have a fairly minimal eslint config file.
  cat >> eslint.config.mjs << 'END'
  import guardian from '@guardian/eslint-config';

  export default [
  	...guardian.configs.recommended,
  	...guardian.configs.jest
  ];
  END
  ```

  3. Remove [unsupported](https://eslint.org/docs/latest/use/configure/migration-guide#cli-flag-changes) `--ext` flag from `lint` script in `package.json`

  ```bash
  # Remove --ext .ts from `npm run lint` script
  sed -i '' '/--ext .ts/d' ./package.json
  ```

## 61.3.3

### Patch Changes

- e62ed3d: Update aws-cdk to 2.1007.0, aws-cdk-lib to 2.189.0, constructs to 10.4.2

## 61.3.2

### Patch Changes

- 63210c1: Update aws-cdk to 2.1005.0, aws-cdk-lib to 2.185.0, constructs to 10.4.2

  > [!NOTE]
  > The versions of `aws-cdk` and `aws-cdk-lib` are no longer in sync.
  > See https://github.com/aws/aws-cdk/issues/32775.

  The following command can be used to check what peer dependencies are required:

  ```bash
  npm info @guardian/cdk@latest version peerDependencies
  ```

## 61.3.1

### Patch Changes

- 57ed86d: GuKCLPolicy: Fix DynamoDB permissions on new KCL v3 tables

## 61.3.0

### Minor Changes

- fabe6d1: Fix construct id for GuKCLPolicy

## 61.2.0

### Minor Changes

- 5cae0ff: Add GuKCLPolicy, a IAM-policy construct for the Kinesis Client Library

## 61.1.4

### Patch Changes

- c19ee84: Update aws-cdk to 2.178.1, aws-cdk-lib to 2.178.1, constructs to 10.4.2

## 61.1.3

### Patch Changes

- f3e3fe8: Update aws-cdk to 2.177.0, aws-cdk-lib to 2.177.0, constructs to 10.4.2

## 61.1.2

### Patch Changes

- fc1b881: Update aws-cdk to 2.175.1, aws-cdk-lib to 2.175.1, constructs to 10.4.2

## 61.1.1

### Patch Changes

- d1b7fa6: Update aws-cdk to 2.175.0, aws-cdk-lib to 2.175.0, constructs to 10.4.2

## 61.1.0

### Minor Changes

- a11349f: Expose taskDefinition, containerDefinition and task in `GuEcsTask`

## 61.0.2

### Patch Changes

- 3098169: Update aws-cdk to 2.172.0, aws-cdk-lib to 2.172.0, constructs to 10.4.2

## 61.0.1

### Patch Changes

- 60639fd: Apply the standard `Stack`, `Stage`, `App` and `gu:repo` tags to the `AWS::IAM::OIDCProvider` resource
  created via the `GitHubOidcProvider` construct.

## 61.0.0

### Major Changes

- d3259e7: Support multiple usages of `GuGithubActionsRole` in a single AWS account

  This significantly changes the resources constructed by `GuGithubActionsRole`,
  specifically, **the construct will no longer instantiate a `GitHubOidcProvider`**.
  This is because you can only ever have one `GitHubOidcProvider` per provider
  domain (ie `token.actions.githubusercontent.com`) - while we may want multiple
  instances of `GuGithubActionsRole` in an AWS account, we can't have the
  `GuGithubActionsRole` construct trying to make a new `GitHubOidcProvider` with
  each instance.

  Consequently, you will need to instantiate the `GitHubOidcProvider` elsewhere
  as a singleton. At the Guardian, we do this with https://github.com/guardian/aws-account-setup.

### Minor Changes

- bf08a5e: Default to GP3 storage type for RDS

## 60.1.3

### Patch Changes

- b488c2e: Update aws-cdk to 2.170.0, aws-cdk-lib to 2.170.0, constructs to 10.4.2

## 60.1.2

### Patch Changes

- b8f4bbe: Update `codemaker` from 1.104.0 to 1.105.0
- 0d7dd47: Update `git-url-parse` from 15.0.0 to 16.0.0

## 60.1.1

### Patch Changes

- d00fa34: Update `aws-sdk` from 2.1691.0 to 2.1692.0

## 60.1.0

### Minor Changes

- 6e67597: feat(riff-raff.yaml): Add `minInstancesInServiceParameters` when applicable

  To complement the changes in https://github.com/guardian/riff-raff/pull/1383,
  add the `minInstancesInServiceParameters` property to the `riff-raff.yaml` file when applicable.

## 60.0.0

### Major Changes

- 1105831: Set CPU architecture of ECS tasks to ARM64
- 8e1c15f: ECS task now uses GuVpc.subnetsFromParameter rather than defaulting to CDK context

  Note that this is a breaking change, because the previous behaviour was [this](https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_stepfunctions_tasks.EcsRunTask.html#subnets)
  - which relied on a CDK context file with details of the different subnets.

### Patch Changes

- 3d26489: Update aws-cdk to 2.166.0, aws-cdk-lib to 2.166.0, constructs to 10.4.2

## 59.5.6

### Patch Changes

- 55c7c09: Update aws-cdk to 2.162.1, aws-cdk-lib to 2.162.1, constructs to 10.4.2

## 59.5.5

### Patch Changes

- c6fed4d: Update aws-cdk to 2.161.1, aws-cdk-lib to 2.161.1, constructs to 10.3.0
- 81e6c5a: chore(deps): bump `codemaker` from 1.103.1 to 1.104.0

## 59.5.4

### Patch Changes

- 08e6833: Revert mistakenly published version v59.5.3

## 59.5.3

**DO NOT USE**: Published by mistake.

## 59.5.2

### Patch Changes

- 1110a11: fix(experimental-ec2-pattern): Create Policy first

  When deploying Prism with the `GuEc2AppExperimental` for the first time, the deployment failed with the cloud-init-output logs stating:

  ```log
  An error occurred (AccessDenied) when calling the DescribeTargetHealth operation: User: arn:aws:sts::000000000000:assumed-role/prism-CODE-InstanceRolePrism/i-0cee86d64de253ca4 is not authorized to perform: elasticloadbalancing:DescribeTargetHealth because no identity-based policy allows the elasticloadbalancing:DescribeTargetHealth action
  ```

  This suggests the instance update was started before the policy was created.

  Make the ASG depend on the policy that grants these permissions to resolve, as CloudFormation creates dependencies first.

- 5add16c: feat(experimental-ec2-pattern): Tag launch template to improve observability

## 59.5.1

### Patch Changes

- fed2598: fix(experimental-ec2-pattern): Add buffer to rolling update timeout

  If we consider the health check grace period to be the time it takes the "normal" user data to run,
  the rolling update should be configured to be a little longer to cover the additional time spent polling the target group.

  A buffer of 1 minute is somewhat arbitrarily chosen.
  Too high a value, then we increase the time it takes to automatically rollback from a failing healthcheck.
  Too low a value, then we risk flaky deploys.

## 59.5.0

### Minor Changes

- f4e2a7c: feat(experimental-ec2-pattern): Pattern to deploy ASG updates w/CFN

  Included in this update is a new experimental pattern `GuEc2AppExperimental`, which can be used in place of a `GuEc2App`:

  ```ts
  import { GuEc2AppExperimental } from "@guardian/cdk/lib/experimental/patterns/ec2-app";
  ```

  This pattern will add an [`AutoScalingRollingUpdate` policy](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-attribute-updatepolicy.html#cfn-attributes-updatepolicy-rollingupdate)
  to the autoscaling group.
  This allows application updates to be performed like a standard CloudFormation update,
  and using the custom logic provided by Riff-Raff's `autoscaling` deployment type is unnecessary.

  This experimental pattern has few requirements.

  ## Add the build number to the application artifact

  This change requires versioned artifacts.

  The easiest way to achieve this is by adding the build number to the filename of the artifact:

  ```ts
  import { UserData } from "aws-cdk-lib/aws-ec2";
  // Use a GitHub Actions provided environment variable
  const buildNumber = process.env.GITHUB_RUN_NUMBER ?? "DEV";

  const userData = UserData.forLinux();
  userData.addCommands(`aws s3 cp s3://dist-bucket/path/to/artifact-${buildNumber}.deb /tmp/artifact.deb`);
  userData.addCommands(`dpkg -i /tmp/artifact.dep`);
  ```

  ## `riff-raff.yaml`

  The `riff-raff.yaml` file should remove the `deploy` action of the `autoscaling` deployment type.
  Though including it shouldn't break anything, it would result in a longer deployment time as instance will be rotated by both CloudFormation and Riff-Raff's custom logic.

  The `uploadArtifacts` step of the `autoscaling` deployment type should still be included, with the `cloud-formation` deployment type depending on it.
  This step uploads the versioned artifact to S3.

  > [!TIP]
  > An [auto-generated `riff-raff.yaml` file](https://github.com/guardian/cdk/blob/main/src/riff-raff-yaml-file/README.md) meets this requirement.

## 59.4.0

### Minor Changes

- 43dc653: feat(asg) Collect all ASG level metrics

  This change should have no cost impact:

  > Group metrics are available at one-minute granularity at no additional charge, but you must enable them.
  > – https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-metrics.html.

  If it does, or if you only want a subset, the escape hatch mechanism can be used:

  ```ts
  declare const asg: AutoScalingGroup;

  const cfnAsg = asg.node.defaultChild as CfnAutoScalingGroup;

  cfnAsg.metricsCollection = [
    {
      granularity: "1Minute",
      metrics: [
        // A subset of metrics
      ],
    },
  ];
  ```

## 59.3.5

### Patch Changes

- 9ff96cd: Update aws-cdk to 2.157.0, aws-cdk-lib to 2.157.0, constructs to 10.3.0

## 59.3.4

### Patch Changes

- 7d214d6: Update `git-url-parse` from 14.1.0 to 15.0.0
- 19d41d3: Update `aws-sdk` from 2.1687.0 to 2.1691.0

## 59.3.3

### Patch Changes

- c57b024: Allow inputs in GuScheduledLambda

## 59.3.2

### Patch Changes

- 8e8a20f: Fix bug preventing creation of multiple VPCs in single stack

## 59.3.1

### Patch Changes

- 89dee99: Update aws-cdk to 2.155.0, aws-cdk-lib to 2.155.0, constructs to 10.3.0
- 9412236: Update `aws-sdk` from 2.1674.0 to 2.1687.0
- 481e40d: Update `codemaker` from 1.102.0 to 1.103.1

## 59.3.0

### Minor Changes

- 18daa5d: enable InstanceMetadataTags on EC2 patterns

## 59.2.4

### Patch Changes

- 72c6eec: Update aws-cdk to 2.153.0, aws-cdk-lib to 2.153.0, constructs to 10.3.0
- bef9b1d: Update `aws-sdk` from 2.1670.0 to 2.1674.0

## 59.2.3

### Patch Changes

- 3b90072: Update `codemaker` from 1.101.0 to 1.102.0
- 82016de: Update `aws-sdk` from 2.1665.0 to 2.1670.0

## 59.2.2

### Patch Changes

- c7426d3: Only set an SSL policy on HTTPS application listeners
- 754c919: Update `aws-sdk` from 2.1664.0 to 2.1665.0

## 59.2.1

### Patch Changes

- 7ed3595: Update `aws-sdk` from 2.1649.0 to 2.1664.0.
- 006e3a4: Update `git-url-parse` from 14.0.0 to 14.1.0.

## 59.2.0

### Minor Changes

- 8700b29: feat(asg): Allow setting the defaultInstanceWarmup option on auto scaling groups provisioned by our EC2 pattern

## 59.1.0

### Minor Changes

- 0a0bce1: : feat(asg): Allow setting the detailedMonitoring option on launch templates provisioned by our EC2 patterns

## 59.0.0

### Major Changes

- e15d900: GuCDK EC2 patterns now require an explicit `UserData` or `GuUserDataProps` input, instead of a string.

  The UserData class comes with helpers that allow us to mutate the user data in our patterns which will be helpful with some of our upcoming work.
  Unfortunately whenever a `string` is passed to our patterns we have to wrap it in a special `CustomUserData` class which disables most of these helpers.

  For applications that were already using `GuUserDataProps` no change is required, however applications that used strings will have to make a small change.

  ```js
  new GuEc2App({
    userData: `#!/usr/bin/bash echo "hello world"`,
    ...
  })
  ```

  becomes

  ```js
  const userData = UserData.forLinux();
  userData.addCommands(`echo "hello world"`);

  new GuEc2App({
    userData,
    ...
  })
  ```

  Note that you no longer need to specify a shebang, by default `UserData` adds one for you. If you need to customize this behaviour you can look at the props accepted by `forLinux`.
  You may also want to look at some of the other methods that UserData has to understand if it may be able to help you in other ways, for example `addS3DownloadCommand` the method helps you write commands to download from S3.

## 58.2.0

### Minor Changes

- 59ffa9d: feat(asg): Allow setting the UpdatePolicy on ASGs provisioned by our EC2 patterns
- 689b59a: Bump @guardian/tsconfig to 1.0.0 and specifically set moduleResolution to "node"

## 58.1.4

### Patch Changes

- c015419: Update aws-cdk to 2.148.0, aws-cdk-lib to 2.148.0, constructs to 10.3.0
- 7051a7c: fix(ec2-app): Use `clientSecretValue` prop over deprecated `clientSecret`
- 9cfabc6: fix(lambda): Use `loggingFormat` prop over deprecated `logFormat`

## 58.1.3

### Patch Changes

- 16c7086: Limit the length of the cognito user pool domainPrefix generated by the Ec2App googleAuth functionality to 63 characters
- 816f3a2: bump codemaker from 1.100.0 to 1.101.0
- 94640e9: bump typedoc from 0.26.2 to 0.26.3
- 4eee825: bump @changesets/cli from 2.27.5 to 2.27.7

## 58.1.2

### Patch Changes

- 87242ca: Update aws-cdk to 2.145.0, aws-cdk-lib to 2.145.0, constructs to 10.3.0

## 58.1.1

### Patch Changes

- 1da0da9: Update aws-cdk to 2.141.0, aws-cdk-lib to 2.141.0, constructs to 10.3.0
- c8400c9: Add useful ASG group metrics (TOTAL_INSTANCES, etc) by default

## 58.1.0

### Minor Changes

- 96cb7dc: Use the recommended ELB security policy `ELBSecurityPolicy-TLS13-1-2-2021-06` which includes TLS 1.3, and is backwards compatible with TLS 1.2.

## 58.0.0

### Major Changes

- fa0719b: BREAKING CHANGE: DevX Backups can no longer be enabled via the `withBackup` prop, which has been removed.

  Users should now opt-in/out of DevX Backups at the construct level (i.e. when defining an RDS instance, cluster or
  DynamoDB table).

  We recommend using the `GuDatabaseInstance` or `GuDynamoTable` to help with this. If these constructs cannot be used,
  resources can also be tagged like this: `Tags.of(myDatabase).add("devx-backup-enabled", "true")`.

## 57.1.0

### Minor Changes

- 8bde0ca: Add Dynamodb construct with default deletion protection and mandatory opt-in/opt-out setting for DevX-backup.

## 57.0.0

### Major Changes

- 7cc8591: BREAKING CHANGE:

  Users of the GuDatabaseInstance class now need to explicitly opt-in/out of
  DevX Backups via the devXBackups prop.

### Minor Changes

- 197228b: GuLambdaFunction uses JSON logging by default, for compatibility with ApplicationLogLevel

## 56.0.3

### Patch Changes

- 89a22f1: Update aws-cdk to 2.136.1, aws-cdk-lib to 2.136.1, constructs to 10.3.0

## 56.0.2

### Patch Changes

- a98acf3: Update aws-cdk to 2.134.0, aws-cdk-lib to 2.134.0, constructs to 10.3.0

## 56.0.1

### Patch Changes

- 44788e5: Update aws-cdk to 2.132.0, aws-cdk-lib to 2.132.0, constructs to 10.3.0

## 56.0.0

### Major Changes

- 5fead41: - Load balancers now add headers with information about the TLS version and cipher suite used during negotiation
  - Load balancers now drop invalid headers before forwarding requests to the target. Invalid headers are described as HTTP header names that do not conform to the regular expression [-A-Za-z0-9]+

### Patch Changes

- a551119: Apply the `App` tag to the launch template created in the EC2 App pattern.
- de7c472: Update dependencies
- e1f3751: Fixes a bug where `this.app` on a `GuStack` is always `undefined`, as it is never set.

  See https://github.com/guardian/cdk/pull/1497#issuecomment-1480997050.

## 55.0.0

### Major Changes

- 6c5e701: Use PROD version of cognito-auth-lambdas instead of INFRA.

  We no longer update/use the INFRA version of cognito-auth-lambdas, although we won't be making any breaking changes to these lambdas there may be a situation if a user of CDK does not update for a long while, when they switch from INFRA to PROD they will suddenly receive a lot of updates to their lambdas.

  Users should take care to verify that any applications use Google Auth are still functional.

## 54.1.0

### Minor Changes

- edf5c7a: - Add `readonlyRootFilesystem` prop to specify whether the container is given read-only access to its root file system
  - Add `containerInsights` prop to enable CloudWatch insights
  - Replace deprecated state machine definition

## 54.0.0

### Major Changes

- 4548884: This change includes some potentially breaking changes for consumers of:
  - [`GuEc2App`](https://guardian.github.io/cdk/classes/patterns.GuEc2App.html)
  - [`GuPlayApp`](https://guardian.github.io/cdk/classes/patterns.GuPlayApp.html) (a subclass of `GuEc2App`)
  - [`GuPlayWorkerApp`](https://guardian.github.io/cdk/classes/patterns.GuPlayWorkerApp.html) (a subclass of `GuEc2App`)
  - [`GuNodeApp`](https://guardian.github.io/cdk/classes/patterns.GuNodeApp.html) (a subclass of `GuEc2App`)

  Since [v49.0.2](https://github.com/guardian/cdk/releases/tag/v49.0.2),
  the EC2 instance profile created in `GuEc2App`, and it's subclasses,
  used the [`AmazonSSMManagedInstanceCore`](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AmazonSSMManagedInstanceCore.html) AWS Managed Policy
  to enable the [SSM+SSH capability](https://github.com/guardian/ssm-scala?tab=readme-ov-file#in-aws).

  In addition to enabling SSM+SSH, this Managed Policy also provided read access to all SSM Parameters.
  This is not least privilege.

  In this version, usage of the `AmazonSSMManagedInstanceCore` Managed Policy is swapped for a custom,
  more minimal, policy.

  > [!IMPORTANT]
  > Before upgrading to this version,
  > ensure your application is not relying on the IAM Policy behaviour provided by `AmazonSSMManagedInstanceCore`.

  If your application is reading SSM Parameters outside the `/STAGE/STACK/APP/*` namespace,
  you will need to add an explicit policy.

  An IAM Policy to read SSM Parameters in the `/STAGE/STACK/APP/*` namespace is already provided by the `GuEc2App` construct,
  via [`GuParameterStoreReadPolicy`](https://guardian.github.io/cdk/classes/constructs_iam.GuParameterStoreReadPolicy.html)

  To understand if your application is impacted,
  consult [this Service Catalogue query](https://metrics.gutools.co.uk/goto/KZhWJVoIg?orgId=1)
  showing CloudFormation stacks using the above _and_ using GuCDK v49.0.2 or above.

  <details><summary>Query ran in Service Catalogue</summary>
  <p>

  ```sql
  with data as (
      select cfn.account_id
           , acc.name as account_name
           , tml.stack_id
           , cfn.last_updated_time
           , cfn.region
           , cfn.stack_name
           , tml.metadata ->> 'gu:cdk:version' as gucdk_version
           , cfn.tags ->> 'gu:repo' as repository
           , cfn.tags ->> 'Stack' as stack
           , cfn.tags ->> 'Stage' as stage
           , cfn.tags ->> 'App' as app
      from    aws_cloudformation_template_summaries tml
              join aws_accounts acc on tml.account_id = acc.id
              join aws_cloudformation_stacks cfn on tml.stack_arn = cfn.arn
      where   tml.metadata is not null
        and (
          (metadata -> 'gu:cdk:constructs')::jsonb ? 'GuEc2App'
              OR (metadata -> 'gu:cdk:constructs')::jsonb ? 'GuPlayApp'
              OR (metadata -> 'gu:cdk:constructs')::jsonb ? 'GuPlayWorkerApp'
              OR (metadata -> 'gu:cdk:constructs')::jsonb ? 'GuNodeApp'
          )
  ),
  ownership as (
      select  distinct full_name
              , galaxies_team
              , team_contact_email
      from    view_repo_ownership
      where   galaxies_team is not null
              and team_contact_email is not null
  )

  select      data.*
              , ownership.galaxies_team
              , ownership.team_contact_email
  from        data
              left join ownership on data.repository = ownership.full_name
  where       gucdk_version like '49%' -- affected version is 49.0.2 onwards, so this will catch some extra stacks, but hopefully not too many!
              OR gucdk_version like '5%';
  ```

  </p>
  </details>

## 53.1.1

### Patch Changes

- ec6bd81: Update aws-cdk to 2.127.0, aws-cdk-lib to 2.127.0, constructs to 10.3.0

## 53.1.0

### Minor Changes

- ac7354f: Support multiple EC2 apps with load balancer access logs enabled

## 53.0.3

### Patch Changes

- 8ead267: Remove direct dependencies that should be peer ones:
  - `aws-cdk-lib`
  - `constructs`

  No change for consumers that provide compatible packages

## 53.0.2

### Patch Changes

- d21b90e: Update aws-cdk to 2.121.1, aws-cdk-lib to 2.121.1, constructs to 10.3.0

## 53.0.1

### Patch Changes

- 2fd963b: Make dependency `@changeset/cli` development only

## 53.0.0

### Major Changes

- af50cf5: Removes supports for Stack Sets (added in #977) as it's no longer used,
  because of a lack of CD tooling support for deploying Stack Sets.

  Removing unused code means less code to maintain, and reduced complexity.

  Should Stack Sets be needed in future, https://github.com/cdklabs/cdk-stacksets offers an alternative approach to creating them in CDK.

## 52.3.1

### Patch Changes

- a473265: fix(deps): Update AWS CDK libraries to 2.114.1, and constructs to 10.3.0

## 52.3.0

### Minor Changes

- 8c40db382: Adds the optional `enableDistributablePolicy` prop to `GuEcsTask` so that consumers of this pattern can decide whether the task IAM role has access to the account's distributable bucket in S3.

## 52.2.1

### Patch Changes

- fcbabb5de: Update AWS CDK libraries to 2.109.0, and constructs to 10.3.0

## 52.2.0

### Minor Changes

- 5ee2c0955: feat(backup): Support backups provided by DevX

  Adds a new property `withBackup` to `GuStack` to enable backups provided by DevX.

  When `true`, all supported resources in the stack will receive a new tag `devx-backup-enabled`.

  To opt in/out an individual resource, you can manually apply this tag.

  See https://github.com/guardian/aws-backup.

## 52.1.0

### Minor Changes

- 8541732ec: feat(riff-raff.yaml): Support cross stack dependencies

  Currently the `riff-raff.yaml` generator is not able to create dependencies between `cloud-formation` deployments. This means each `cloud-formation` deployment could happen at the same time.

  This does not work in the scenario where we have:
  - Stack A containing a bucket
  - Stack B CODE containing an app that uses A's bucket
  - Stack B PROD containing an app that uses A's bucket

  That is, we can't guarantee Stack A is deployed first.

  In this change we add support for the scenario where we have a shared resources stack.
  The generated `riff-raff.yaml` file will describe that Stack B CODE, and Stack B PROD depend on Stack A.

  It uses the AWS CDK mechanism https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.Stack.html#addwbrdependencytarget-reason.

## 52.0.0

### Major Changes

- 2fd7d333c: Remove support for classic load balancers.

  Use of application load balancers (ALBs) is considered best practice,
  as ALBs are receiving [more capabilities](https://aws.amazon.com/elasticloadbalancing/features/) than elastic (classic) load balancers (ELBs).
  GuCDK should be encoding best practice, so remove support for ELBs.

  Please adopt application load balancers instead, or if necessary, use ELBs directly from AWS CDK.
