"use server";

import { redirect } from "next/navigation";

import { isAllowedEmail } from "../../lib/admins.ts";
import { createSession } from "../../lib/session.ts";

/**
 * Sign in with an allowlisted email address.
 *
 * There is no second step: the address itself is the credential. That is a
 * deliberate choice, and it has one consequence worth stating plainly —
 * the account list is the entire security boundary. Anyone who knows a listed
 * address can sign in from anywhere, so keep it to addresses you control and
 * treat them the way you would treat a password.
 *
 * Removing an address takes effect on that person's very next request, because
 * readSession() re-checks the allowlist every time rather than trusting the
 * cookie's contents.
 */
export async function signIn(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!(await isAllowedEmail(email))) {
    redirect("/admin/login?error=notallowed");
  }

  await createSession(email);
  redirect("/admin");
}
