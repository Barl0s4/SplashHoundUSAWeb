"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";

import { requestLoginLink, devInstantSignIn } from "./actions.ts";
import { initialLoginState } from "./state.ts";

const LINK_ERRORS: Record<string, string> = {
  missing: "That sign-in link was incomplete. Please request a new one.",
  notallowed: "That address is not on the allowlist, so it cannot sign in.",
  invalid: "That sign-in link has already been used or has expired. Please request a new one.",
};

export default function LoginForm({ allowInstant = false }: { allowInstant?: boolean }) {
  const [state, formAction, pending] = useActionState(requestLoginLink, initialLoginState);
  const linkError = LINK_ERRORS[useSearchParams().get("error") ?? ""];

  return (
    <form action={formAction}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="adm-login-logo" src="/images/Logo_Version2.png" alt="Splash Hound USA" />

      <h1 className="adm-h1">Sign in</h1>
      <p className="adm-lede">
        Enter your email and we will send you a link that signs you in. There is no password to
        remember.
      </p>

      {linkError && !state.message && <p className="adm-err">{linkError}</p>}
      {state.message && <p className={state.ok ? "adm-ok" : "adm-err"}>{state.message}</p>}

      <label className="adm-field">
        <span className="adm-label">Email address</span>
        <input
          className="adm-input"
          type="email"
          name="email"
          autoComplete="email"
          required
          disabled={pending}
          placeholder="you@example.com"
        />
      </label>

      <button type="submit" className="adm-btn" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>

      {/* Local development only. The action refuses to run in production even
          if this button were somehow submitted. */}
      {allowInstant && (
        <>
          <button
            type="submit"
            formAction={devInstantSignIn}
            className="adm-btn adm-btn-quiet"
            style={{ width: "100%", marginTop: "0.6rem" }}
          >
            Skip the email — sign in now
          </button>
          <p className="adm-hint" style={{ textAlign: "center" }}>
            Development only. On the live site the emailed link is required.
          </p>
        </>
      )}
    </form>
  );
}
