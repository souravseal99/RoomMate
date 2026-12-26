import { describe, expect, it } from "vitest";
import { normalizeUpiId } from "@common/utils/upi";

describe("normalizeUpiId", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeUpiId("  Alice.Name@Bank  ")).toBe("alice.name@bank");
  });

  it.each([
    null,
    undefined,
    123,
    {},
    "",
    "alice",
    "alice@@bank",
    "a@bank",
    "alice@b",
    "alice name@bank",
    "alice@bank!",
    "a".repeat(65) + "@bank",
  ])("rejects invalid input %j", (value) => {
    expect(normalizeUpiId(value)).toBeNull();
  });

  it("accepts supported punctuation", () => {
    expect(normalizeUpiId("alice_1-2@bank.co")).toBe("alice_1-2@bank.co");
  });
});
