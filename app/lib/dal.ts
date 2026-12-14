/**
 * The authorization boundary.
 *
 * Next's docs are explicit that Proxy must not be the only gate — Server
 * Functions are reachable by direct POST, and a matcher change can silently
 * remove Proxy coverage. So every admin page and every Server Action calls
 * `requireAdmin()` itself. Proxy is only there to spare signed-out visitors a
 * flash of the admin shell.
 */

import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { readSession, type Session } from "./session.ts";

/** Memoized per render, so one page does not verify the cookie repeatedly. */
export const getSession = cache(readSession);

export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** For Server Actions, which should fail rather than redirect. */
export async function requireAdminForAction(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new Error("Not signed in.");
  return session;
}
