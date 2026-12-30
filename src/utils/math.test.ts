import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sum } from "./math";

describe("sum", () => {
  it("should sum a list of numbers", () => {
    const numbers = [1, 2, 3, 4, 0];
    assert.equal(sum(numbers), 10);
  });
});
