import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { listenMock } = vi.hoisted(() => ({
  listenMock: vi.fn(),
}));

vi.mock("dotenv/config", () => ({}));

vi.mock("../../src/app.js", () => ({
  createApp: vi.fn(() => ({
    listen: listenMock,
  })),
}));

describe("Server startup configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    vi.stubEnv("POW_DIFFICULTY", "2");

    vi.spyOn(console, "log").mockImplementation(() => {});

    listenMock.mockImplementation((port, callback) => {
      callback();
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("should start the server on the default port", async () => {
    vi.stubEnv("PORT", undefined);

    await import("../../src/server.js");

    expect(listenMock).toHaveBeenCalledWith(3000, expect.any(Function));

    expect(console.log).toHaveBeenCalledWith("LuxChain API is running.");
  });

  it("should start the server on a configured port", async () => {
    vi.stubEnv("PORT", "8080");

    await import("../../src/server.js");

    expect(listenMock).toHaveBeenCalledWith(8080, expect.any(Function));

    expect(console.log).toHaveBeenCalledWith("Server: http://localhost:8080");

    expect(console.log).toHaveBeenCalledWith("Proof-of-Work difficulty: 2");
  });

  it.each(["0", "-1", "65536", "3000.5", "invalid"])(
    "should reject invalid port %s",
    async (port) => {
      vi.stubEnv("PORT", port);

      await expect(import("../../src/server.js")).rejects.toThrow(
        "PORT must be an integer between 1 and 65535.",
      );

      expect(listenMock).not.toHaveBeenCalled();
    },
  );
});
