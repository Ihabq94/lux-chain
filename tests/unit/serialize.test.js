import { describe, it, expect } from "vitest";
import { stableStringify } from "../../src/utils/serialize.js";

describe("Deterministic JSON serialization", () => {
  it("should serialize objects with different key orders identically", () => {
    const first = { owner: "Ihab", id: "001" };
    const second = { id: "001", owner: "Ihab" };

    expect(stableStringify(first)).toBe(stableStringify(second));
    expect(stableStringify(first)).toBe('{"id":"001","owner":"Ihab"}');
  });

  it("should sort keys inside nested objects", () => {
    const first = {
      product: { serial: "001", brand: "Rolex" },
      owner: "Ihab",
    };

    const second = {
      owner: "Ihab",
      product: { brand: "Rolex", serial: "001" },
    };

    expect(stableStringify(first)).toBe(stableStringify(second));
  });

  it("should preserve the order of arrays", () => {
    const first = ["Manufacturer", "Dealer", "Customer"];
    const second = ["Customer", "Dealer", "Manufacturer"];

    expect(stableStringify(first)).not.toBe(stableStringify(second));

    expect(stableStringify(first)).toBe(JSON.stringify(first));
  });
});
