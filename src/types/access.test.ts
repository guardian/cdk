import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Peer } from "aws-cdk-lib/aws-ec2";
import { AccessScope } from "../constants";
import { AppAccess } from "./access";

describe("AppAccess.validate", () => {
  it("should correctly validate RestrictedAccess", () => {
    assert.doesNotThrow(() => {
      AppAccess.validate({
        scope: AccessScope.RESTRICTED,
        cidrRanges: [Peer.ipv4("1.2.3.4/21"), Peer.ipv4("10.0.0.0/0")],
      });
    });
  });

  it("should not allow RestrictedAccess to grant global access", () => {
    assert.throws(
      () => {
        AppAccess.validate({
          scope: AccessScope.RESTRICTED,
          cidrRanges: [Peer.ipv4("1.2.3.4/21"), Peer.anyIpv4()],
        });
      },
      {
        message: `Restricted apps cannot be globally accessible. Adjust CIDR ranges (1.2.3.4/21, 0.0.0.0/0) or use Public.`,
      },
    );
  });

  it("should correctly validate InternalAccess", () => {
    assert.doesNotThrow(() => {
      AppAccess.validate({
        scope: AccessScope.INTERNAL,
        cidrRanges: [Peer.ipv4("10.0.0.0/0")],
      });
    });
  });

  it("should not allow InternalAccess to grant external access", () => {
    assert.throws(
      () => {
        AppAccess.validate({
          scope: AccessScope.INTERNAL,
          cidrRanges: [Peer.ipv4("10.0.0.0/0"), Peer.ipv4("1.2.3.4/21")],
        });
      },
      {
        message: `Internal apps should only be accessible on 10. ranges. Adjust CIDR ranges (10.0.0.0/0, 1.2.3.4/21) or use Restricted.`,
      },
    );
  });
});
