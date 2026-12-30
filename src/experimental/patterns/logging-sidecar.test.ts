import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Token } from "aws-cdk-lib";
import { guardianFluentBitConfig, LOGGING_SIDECAR_IMAGE, LOGGING_SIDECAR_IMAGE_DIGEST } from "./logging-sidecar";

describe("guardianFluentBitConfig", () => {
  const identity = { stack: "deploy", stage: "PROD", app: "amiable", repositoryName: "guardian/amiable" };

  it("writes the application identity directly into the config", () => {
    const config = guardianFluentBitConfig(identity);

    assert.ok(
      config.includes(
        [
          "    Add ShippedBy devx-logs",
          `    Add gu:logging-sidecar ${LOGGING_SIDECAR_IMAGE_DIGEST}`,
          "    Add stack deploy",
          "    Add stage PROD",
          "    Add app amiable",
          "    Add gu:repo guardian/amiable",
          "    Add task amiable",
        ].join("\n"),
      ),
    );
  });

  it("identifies the sidecar by the digest of the image it runs", () => {
    assert.match(LOGGING_SIDECAR_IMAGE_DIGEST, /^sha256:[0-9a-f]{64}$/);
    assert.equal(LOGGING_SIDECAR_IMAGE.endsWith(`@${LOGGING_SIDECAR_IMAGE_DIGEST}`), true);
  });

  it("leaves OUTPUT_PLUGIN as the only environment variable", () => {
    const variables = guardianFluentBitConfig(identity).match(/\$\{[^}]+\}/g);

    assert.deepEqual(variables, ["${OUTPUT_PLUGIN}"]);
  });

  it("omits the gu:repo field when the repository is unknown", () => {
    const config = guardianFluentBitConfig({ ...identity, repositoryName: undefined });

    assert.ok(!config.includes("gu:repo"));
    assert.ok(config.includes("    Add app amiable\n    Add task amiable"));
  });

  for (const [label, app] of [
    ["whitespace", "my app"],
    ["a newline", "my\napp"],
    ["an environment variable reference", "${APP}"],
  ] as const) {
    it(`rejects values containing ${label}`, () => {
      assert.throws(() => guardianFluentBitConfig({ ...identity, app }), {
        message: `The logging sidecar cannot use app "${app}": it must not contain whitespace or "\${".`,
      });
    });
  }

  it("rejects unresolved tokens", () => {
    const stage = Token.asString({ Ref: "Stage" });

    assert.throws(() => guardianFluentBitConfig({ ...identity, stage }), {
      message: "The logging sidecar requires a concrete stage, but received an unresolved token.",
    });
  });
});
