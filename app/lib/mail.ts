/**
 * Delivering the sign-in link.
 *
 * With a Resend key set, the link is emailed. Without one, in development only,
 * it is printed to the terminal running `npm run dev` so the admin can be used
 * before any mail account exists. In production a missing key is a hard error:
 * silently logging a sign-in link to a server console would be a way in.
 */

import "server-only";

const FROM = process.env.MAIL_FROM ?? "Splash Hound Admin <onboarding@resend.dev>";

export async function sendLoginLink(email: string, url: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is not set, so the sign-in link cannot be emailed.");
    }
    console.log(
      `\n  ──────────────────────────────────────────────\n` +
        `  Sign-in link for ${email}\n\n  ${url}\n` +
        `  ──────────────────────────────────────────────\n`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to: [email],
      subject: "Your Splash Hound admin sign-in link",
      text:
        `Here is your sign-in link for the Splash Hound USA admin.\n\n${url}\n\n` +
        `It works once and expires in 15 minutes.\n\n` +
        `If you did not ask to sign in, you can ignore this email.`,
    }),
  });

  if (!response.ok) {
    // Body may carry provider detail; keep it out of the user-facing message.
    console.error("[mail] Resend rejected the request:", response.status, await response.text());
    throw new Error("Could not send the sign-in email. Please try again.");
  }
}
