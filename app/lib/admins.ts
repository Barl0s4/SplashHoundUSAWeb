/**
 * Who is allowed into /admin.
 *
 * An allowlist in an environment variable, not a users table: there are two
 * people, and this way removing someone is a config change that takes effect on
 * their very next request, with no stale row to forget about.
 */

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedEmail(email: string): boolean {
  const normalised = email.trim().toLowerCase();
  return normalised.length > 0 && adminEmails().includes(normalised);
}
