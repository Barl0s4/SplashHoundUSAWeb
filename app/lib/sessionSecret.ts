/**
 * Reading the sign-in configuration out of the environment.
 *
 * Pure and dependency-free on purpose: app/lib/session.ts imports "server-only"
 * and so cannot be loaded by the test runner, but this logic is exactly the
 * kind that is worth testing, because getting it wrong takes the deployed site
 * down in a way that is hard to read from a 500 page.
 */

export const MIN_SECRET_LENGTH = 32;

/**
 * Hosting panels and shells add things. A value pasted with a trailing newline,
 * or wrapped in quotes that were meant as shell syntax rather than part of the
 * key, is still the value the person intended. Normalising here means the same
 * secret is used to sign and to verify, whatever surrounded it.
 *
 * A generated secret is base64url, which never contains a quote or a space, so
 * nothing legitimate is lost by stripping them.
 */
export function normalizeSecret(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim();

  const quoted =
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")));

  return quoted ? trimmed.slice(1, -1).trim() : trimmed;
}

/**
 * null when sign-in is usable; otherwise one sentence saying what is wrong.
 * Never contains the secret itself.
 */
export function sessionSecretProblem(raw: string | undefined): string | null {
  const value = normalizeSecret(raw);

  if (!value) return "SESSION_SECRET is not set.";

  if (value.length < MIN_SECRET_LENGTH) {
    return `SESSION_SECRET is only ${value.length} characters long; it needs at least ${MIN_SECRET_LENGTH}.`;
  }

  return null;
}
