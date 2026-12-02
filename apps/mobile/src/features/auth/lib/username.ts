/** Same rule as the API: 3–20 lowercase letters, digits, dots or underscores. */
export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

/** What people type ("@Jules ") as the API stores it ("jules"). */
export function normalizeUsername(value: string) {
  return value.trim().replace(/^@/, '').toLowerCase();
}
