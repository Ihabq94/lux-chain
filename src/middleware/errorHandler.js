import { AppError } from "../errors/AppError.js";

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON payload.",
    });
  }

  if (err instanceof AppError) {
    const statusCode = err.statusCode;

    if (
      Number.isInteger(statusCode) &&
      statusCode >= 400 &&
      statusCode < 500
    ) {
      return res.status(statusCode).json({
        error: err.message,
      });
    }
  }

  return res.status(500).json({
    error: "Internal server error.",
  });
}