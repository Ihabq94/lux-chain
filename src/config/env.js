import "dotenv/config";

export function getPowDifficulty() {
  const rawValue = process.env.POW_DIFFICULTY;

  if (rawValue === undefined) {
    return 2;
  }

  const difficulty = Number(rawValue);

  if (
    !Number.isInteger(difficulty) ||
    difficulty < 1 ||
    difficulty > 4
  ) {
    throw new RangeError(
      "POW_DIFFICULTY must be an integer between 1 and 4."
    );
  }

  return difficulty;
}