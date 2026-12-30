import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Stack } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { Topic } from "aws-cdk-lib/aws-sns";
import { AppIdentity } from "./identity";

describe("AppIdentity.addAppToStringEnd", () => {
  it("should title case the app before suffixing it", () => {
    const actual = AppIdentity.addAppToStringEnd({ app: "myapp" }, "InstanceType");
    const expected = "InstanceTypeMyapp";
    assert.equal(actual, expected);
  });

  it("should work with title case input", () => {
    const actual = AppIdentity.addAppToStringEnd({ app: "MyApp" }, "InstanceType");
    const expected = "InstanceTypeMyApp";
    assert.equal(actual, expected);
  });

  it("should work with uppercase input", () => {
    const actual = AppIdentity.addAppToStringEnd({ app: "MYAPP" }, "InstanceType");
    const expected = "InstanceTypeMYAPP";
    assert.equal(actual, expected);
  });

  it("should handle non-alphanumeric characters (e.g. hyphens)", () => {
    const actual = AppIdentity.addAppToStringEnd({ app: "my-app" }, "InstanceType");
    const expected = "InstanceTypeMyapp";
    assert.equal(actual, expected);
  });
});

describe("AppIdentity.taggedConstruct", () => {
  it("should apply a tag to a resource", () => {
    // not using any Gu constructs to purely test the impact of AppIdentity.taggedConstruct
    const stack = new Stack();

    const snsTopic = new Topic(stack, "myTopic");
    const appIdentity: AppIdentity = { app: "testing" };

    AppIdentity.taggedConstruct(appIdentity, snsTopic);

    Template.fromStack(stack).hasResourceProperties("AWS::SNS::Topic", {
      Tags: [
        {
          Key: "App",
          Value: "testing",
        },
      ],
    });
  });
});
