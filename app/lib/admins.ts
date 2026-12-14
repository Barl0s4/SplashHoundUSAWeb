/**
 * Who is allowed into /admin.
 *
 * The database is the only source. Accounts are added and removed at
 * /admin/people, or with `npm run admin` when nobody can get in to use it.
 *
 * This fails closed on purpose. readContent falls back to the defaults when the
 * database cannot be read, and the default account list is empty, so a database
 * problem refuses everyone rather than letting anyone through. The way back in
 * is the command-line tool, which talks to the database directly.
 *
 * The check runs on every request (see readSession), so removing an account
 * locks that person out on their very next click.
 */

import "server-only";

import { isOnList, mergeAllowlist } from "./allowlist.ts";
import { readContent } from "./content.ts";

/** Every address that may sign in, normalised and de-duplicated. */
export async function allowedEmails(): Promise<string[]> {
  const record = await readContent("admins");
  return mergeAllowlist(
    [],
    record.data.people.map((person) => person.email),
  );
}

export async function isAllowedEmail(email: string): Promise<boolean> {
  return isOnList(email, await allowedEmails());
}

/**
 * Used by the sign-in page to explain an empty database, which would otherwise
 * look like "your address is wrong" to someone whose address is fine.
 */
export async function hasAnyAccount(): Promise<boolean> {
  return (await allowedEmails()).length > 0;
}
