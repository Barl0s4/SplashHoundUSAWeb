/**
 * Magic-link sign-in.
 *
 * Only the SHA-256 of each link token is stored, so a copy of the database does
 * not let anyone sign in. Consumption is a single UPDATE ... RETURNING, which
 * makes "use once" atomic rather than a read-then-write race.
 */

import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { db } from "./db.ts";

const TOKEN_TTL_MINUTES = 15;
/** Per email, per hour. Stops the form being used to spam someone's inbox. */
const MAX_LINKS_PER_HOUR = 5;

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/**
 * Returns the raw token to put in the link, or null if this address has asked
 * too many times in the last hour.
 */
export async function createLoginToken(email: string): Promise<string | null> {
  const sql = db();
  const normalised = email.trim().toLowerCase();

  const [{ count }] = (await sql`
    select count(*)::int as count
      from login_tokens
     where email = ${normalised}
       and created_at > now() - interval '1 hour'
  `) as { count: number }[];

  if (count >= MAX_LINKS_PER_HOUR) return null;

  const raw = randomBytes(32).toString("base64url");

  await sql`
    insert into login_tokens (token_hash, email, expires_at)
    values (
      ${hashToken(raw)},
      ${normalised},
      now() + ${`${TOKEN_TTL_MINUTES} minutes`}::interval
    )
  `;

  // Opportunistic tidy-up; keeps the table from growing without a cron job.
  await sql`delete from login_tokens where expires_at < now() - interval '1 day'`;

  return raw;
}

/**
 * Spend a token. Returns the email it was issued to, or null if it is unknown,
 * already used, or expired. The same token can never succeed twice.
 */
export async function consumeLoginToken(raw: string): Promise<string | null> {
  if (!raw) return null;
  const sql = db();

  const rows = (await sql`
    update login_tokens
       set used_at = now()
     where token_hash = ${hashToken(raw)}
       and used_at is null
       and expires_at > now()
    returning email
  `) as { email: string }[];

  return rows[0]?.email ?? null;
}
