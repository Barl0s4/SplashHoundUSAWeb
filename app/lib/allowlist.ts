/**
 * Who may sign in, as pure list logic.
 *
 * Kept apart from admins.ts, which reads the database and so imports
 * "server-only" and cannot be loaded by the test runner. Everything here is
 * ordinary string handling, which is exactly the part worth testing: an
 * allowlist that silently normalises differently in two places is a lockout.
 */

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Normalise a list of addresses and drop duplicates and blanks. Takes two lists
 * because de-duplicating across sources is the part that is easy to get wrong.
 */
export function mergeAllowlist(first: string[], second: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const candidate of [...first, ...second]) {
    const email = normalizeEmail(candidate);
    if (email && !seen.has(email)) {
      seen.add(email);
      out.push(email);
    }
  }

  return out;
}

export function isOnList(email: string, allowlist: string[]): boolean {
  const normalised = normalizeEmail(email);
  return normalised.length > 0 && allowlist.includes(normalised);
}
