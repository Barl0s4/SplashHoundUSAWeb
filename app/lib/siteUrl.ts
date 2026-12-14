/**
 * Validating the origin that sign-in links are built from.
 *
 * Pure and dependency-free so it can be unit-tested: this is a security check,
 * and a security check that is only exercised in production is a security check
 * nobody has run.
 */

export function normalizeSiteUrl(value: string, isProduction: boolean): string {
  const url = value.trim().replace(/\/+$/, "");

  if (!url) {
    throw new Error("SITE_URL is empty.");
  }

  if (isProduction && !url.startsWith("https://")) {
    throw new Error(
      "SITE_URL must start with https:// in production — a sign-in link sent over http would " +
        "travel in the clear, and the token in it is enough to sign in.",
    );
  }

  if (!/^https?:\/\/[^\s/]+$/.test(url)) {
    throw new Error(
      `SITE_URL should be just the site's address, like https://splashhoundusa.com — got "${value}".`,
    );
  }

  return url;
}
