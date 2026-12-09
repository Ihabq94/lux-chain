import { describe, it, expect, vi } from "vitest";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { AppError } from "../../src/errors/AppError.js";

describe("Error handler middleware", () => {
  it("should delegate the error when headers have already been sent", () => {
    const error = new Error("Response already started");

    const req = {};

    const res = {
      headersSent: true,
      status: vi.fn(),
      json: vi.fn(),
    };

    const next = vi.fn();

    errorHandler(error, req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it.each([399, 500, 422.5, "422"])(
    "should return HTTP 500 for unsupported status code %s",
    (statusCode) => {
      const error = new AppError("Sensitive internal error.", statusCode);

      const req = {};

      const res = {
        headersSent: false,
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
      };

      const next = vi.fn();

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        error: "Internal server error.",
      });

      expect(next).not.toHaveBeenCalled();
    },
  );

  it("should handle AppError with its default status code", () => {
    const error = new AppError("Internal failure.");

    const req = {};

    const res = {
      headersSent: false,
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    errorHandler(error, req, res, next);

    expect(error.statusCode).toBe(500);
    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      error: "Internal server error.",
    });
  });
});
