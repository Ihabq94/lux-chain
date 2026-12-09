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
    return res.status(400).json({
      error: "Transaction must be a JSON object.",
    });
  }

  const {
    serialNumber,
    fromAddress,
    toAddress,
    timestamp,
  } = transaction;

  if (!isNonEmptyString(serialNumber)) {
    return res.status(400).json({
      error: "Serial number must be a non-empty string.",
    });
  }

  if (
    fromAddress !== null &&
    !isNonEmptyString(fromAddress)
  ) {
    return res.status(400).json({
      error: "Sender must be null or a non-empty string.",
    });
  }

  if (!isNonEmptyString(toAddress)) {
    return res.status(400).json({
      error: "Recipient must be a non-empty string.",
    });
  }

  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
    return res.status(400).json({
      error: "Timestamp must be a positive safe integer.",
    });
  }

  req.body = {
    serialNumber: serialNumber.trim(),
    fromAddress: fromAddress === null ? null : fromAddress.trim(),
    toAddress: toAddress.trim(),
    timestamp,
  };

  next();
}