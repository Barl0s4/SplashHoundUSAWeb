/**
 * Signed session cookies.
 *
 * A short-lived JWT in an httpOnly cookie, per the pattern in Next's own
 * authentication guide. No session table: with two users there is nothing to
 * gain from server-side session storage that the allowlist check below does not
 * already give us.
 */

import "server-only";

import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

import { isAllowedEmail } from "./admins.ts";
import { normalizeSecret, sessionSecretProblem } from "./sessionSecret.ts";

export const SESSION_COOKIE = "splash_admin_session";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export type Session = { email: string };

function secret(): Uint8Array {
  const problem = sessionSecretProblem(process.env.SESSION_SECRET);
  if (problem) {
    throw new Error(
      `${problem} Generate one with: ` +
        "node -e \"console.log(require('crypto').randomBytes(32).toString('base64url'))\"",
    );
  }
  return new TextEncoder().encode(normalizeSecret(process.env.SESSION_SECRET));
}

export async function createSession(email: string): Promise<void> {
  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret());

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const email = typeof payload.email === "string" ? payload.email : null;

    // Re-checked on every request, not just at sign-in: taking an address out of
    // the account list locks that person out immediately, even though their cookie
    // is still cryptographically valid.
    if (!email || !(await isAllowedEmail(email))) return null;

    return { email };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
