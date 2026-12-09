import { AppError } from "../errors/AppError.js";

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateTransaction(req, res, next) {
  const transaction = req.body;

  if (
    !transaction ||
    typeof transaction !== "object" ||
    Array.isArray(transaction)
  ) {
    return next(
      new AppError("Transaction must be a JSON object.", 400)
    );
  }

  const {
    serialNumber,
    fromAddress,
    toAddress,
    timestamp,
  } = transaction;

  if (!isNonEmptyString(serialNumber)) {
    return next(
      new AppError("Serial number must be a non-empty string.", 400)
    );
  }

  if (
    fromAddress !== null &&
    !isNonEmptyString(fromAddress)
  ) {
    return next(
      new AppError("Sender must be null or a non-empty string.", 400)
    );
  }

  if (!isNonEmptyString(toAddress)) {
    return next(
      new AppError("Recipient must be a non-empty string.", 400)
    );
  }

  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
    return next(
      new AppError("Timestamp must be a positive safe integer.", 400)
    );
  }

  req.body = {
    serialNumber: serialNumber.trim(),
    fromAddress: fromAddress === null ? null : fromAddress.trim(),
    toAddress: toAddress.trim(),
    timestamp,
  };

  next();
}