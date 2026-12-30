import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { join } from "path";
import { Annotations, App, Aspects, Stack } from "aws-cdk-lib";
import { CfnInclude } from "aws-cdk-lib/cloudformation-include";
import { LibraryInfo } from "../constants";
import { simpleGuStackForTesting } from "../utils/test";
import { CfnIncludeReporter } from "./cfn-include-reporter";

describe("CfnIncludeReporter aspect", () => {
  it("prompts to check for stateful resources", (t) => {
    const warning = t.mock.method(Annotations.prototype, "addWarning");

    const app = new App();

    const stack = new Stack(app, "Test");
    new CfnInclude(stack, "Template", { templateFile: join(__dirname, "__data__", "cfn.yaml") });

    Aspects.of(stack).add(new CfnIncludeReporter());

    app.synth();

    assert.deepEqual(
      warning.mock.calls.map((call) => call.arguments),
      [
        [
          `As you're migrating a YAML/JSON template to ${LibraryInfo.NAME}, be sure to check for any stateful resources! See https://github.com/guardian/cdk/blob/main/docs/stateful-resources.md.`,
        ],
      ],
    );
  });

  it("does not prompt to check for stateful resources", (t) => {
    const warning = t.mock.method(Annotations.prototype, "addWarning");

    const stack = simpleGuStackForTesting();
    Aspects.of(stack).add(new CfnIncludeReporter());

    App.of(stack)?.synth();

    assert.equal(warning.mock.callCount(), 0);
  });
});
