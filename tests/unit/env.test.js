import { describe, it, expect, afterEach, vi } from "vitest";
import { getPowDifficulty } from "../../src/config/env.js";

describe("Environment configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should use difficulty 2 by default", () => {
    vi.stubEnv("POW_DIFFICULTY", undefined);

    expect(getPowDifficulty()).toBe(2);
  });

  it("should read difficulty from the environment", () => {
    vi.stubEnv("POW_DIFFICULTY", "1");

    expect(getPowDifficulty()).toBe(1);
  });

  it("should support different valid difficulty levels", () => {
    for (const difficulty of [1, 2, 3, 4]) {
      vi.stubEnv("POW_DIFFICULTY", String(difficulty));

      expect(getPowDifficulty()).toBe(difficulty);
    }
  });

  it("should reject invalid environment values", () => {
    for (const value of ["0", "-1", "5", "abc", "1.5", ""]) {
      vi.stubEnv("POW_DIFFICULTY", value);

      expect(() => getPowDifficulty()).toThrow(RangeError);
    }
  });
});
