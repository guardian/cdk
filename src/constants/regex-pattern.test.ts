import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RegexPattern } from "./regex-pattern";

describe("the regex patterns", () => {
  it("should successfully regex against valid ARNs", () => {
    const regex = new RegExp(RegexPattern.ARN);
    assert.equal(regex.test("fooooo"), false);
    assert.equal(regex.test("arn:aws:rds:us-east-2:123456789012:db:my-mysql-instance-1"), true);
  });

  it("should successfully regex against ACM ARNs", () => {
    const regex = new RegExp(RegexPattern.ACM_ARN);
    assert.equal(regex.test("arn:aws:acm:eu-west-1:000000000000:certificate/123abc-0000-0000-0000-123abc"), true);
    assert.equal(regex.test("arn:aws:acm:eu-west-1:000000000000:tls/123abc-0000-0000-0000-123abc"), false);
  });
});
