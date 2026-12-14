"use client";

import { useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";

import { signIn } from "./actions.ts";

const ERRORS: Record<string, string> = {
  notallowed: "That address cannot sign in. Check the spelling, or ask for it to be added.",
};

/** Separate component so useFormStatus can read the enclosing form's state. */
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="adm-btn" disabled={pending} style={{ width: "100%" }}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export default function LoginForm() {
  const error = ERRORS[useSearchParams().get("error") ?? ""];

  return (
    <form action={signIn}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="adm-login-logo" src="/images/Logo_Version2.png" alt="Splash Hound USA" />

      <h1 className="adm-h1">Sign in</h1>
      <p className="adm-lede">Enter your email address to open the site editor.</p>

      {error && <p className="adm-err">{error}</p>}

      <label className="adm-field">
        <span className="adm-label">Email address</span>
        <input
          className="adm-input"
          type="email"
          name="email"
          autoComplete="email"
          required
          autoFocus
          placeholder="you@example.com"
        />
      </label>

      <SubmitButton />
    </form>
  );
}
