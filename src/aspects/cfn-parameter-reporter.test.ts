import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Annotations, App, Aspects } from "aws-cdk-lib";
import { GuStringParameter } from "../constructs/core";
import { simpleGuStackForTesting } from "../utils/test";
import { CfnParameterReporter } from "./cfn-parameter-reporter";

describe("CfnParameterReporter aspect", () => {
  it("should prompt to confirm SSM Parameter exists", (t) => {
    const info = t.mock.method(Annotations.prototype, "addInfo");

    const stack = simpleGuStackForTesting();
    new GuStringParameter(stack, "DatabasePassword", { fromSSM: true, default: "/TEST/test/my-app/database-password" });
    Aspects.of(stack).add(new CfnParameterReporter());

    App.of(stack)?.synth();

    assert.ok(
      info.mock.calls.some(
        (call) =>
          call.arguments[0] ===
          "Stack reads the SSM Parameter '/TEST/test/my-app/database-password'. Ensure it exists prior to deployment.",
      ),
    );
  });
});
