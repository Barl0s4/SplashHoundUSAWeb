"use server";

import { redirect } from "next/navigation";

import { isAllowedEmail } from "../../lib/admins.ts";
import { createLoginToken } from "../../lib/auth.ts";
import { createSession } from "../../lib/session.ts";
import { sendLoginLink } from "../../lib/mail.ts";
import { siteOrigin } from "../../lib/site.ts";
import type { LoginState } from "./state.ts";

/**
 * The reply is deliberately identical whether the address is on the allowlist,
 * is not, or has asked too many times. Otherwise this form would tell a stranger
 * which addresses can edit the site.
 */
const SENT: LoginState = {
  ok: true,
  message: "If that address can sign in, a link is on its way. It works once and expires in 15 minutes.",
};

export async function requestLoginLink(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return { ok: false, message: "Please enter your email address." };
  }

  if (!isAllowedEmail(email)) return SENT;

  try {
    const token = await createLoginToken(email);
    if (!token) return SENT; // rate limited

    const url = `${await siteOrigin()}/admin/login/verify?token=${encodeURIComponent(token)}`;
    await sendLoginLink(email, url);
  } catch (error) {
    console.error("[login] could not issue a sign-in link:", error);
    return { ok: false, message: "Something went wrong sending the link. Please try again." };
  }

  return SENT;
}

/**
 * Instant sign-in, for local development only.
 *
 * Skips the emailed link: type an allowlisted address and you are in. That is
 * only acceptable because an email address is not a secret — anyone who knows
 * it could use it. In production the emailed link is what proves the person
 * actually controls that inbox, so this refuses to run there.
 *
 * The guard is in the action, not just on the button. Hiding the button would
 * change nothing: a Server Action is reachable by direct POST.
 */
export async function devInstantSignIn(formData: FormData): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Instant sign-in is not available in production.");
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!isAllowedEmail(email)) {
    redirect("/admin/login?error=notallowed");
  }

  await createSession(email);
  redirect("/admin");
}
