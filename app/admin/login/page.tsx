import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSession } from "../../lib/dal.ts";
import { hasAnyAccount } from "../../lib/admins.ts";
import { sessionSecretProblem } from "../../lib/sessionSecret.ts";
import LoginForm from "./LoginForm.tsx";

export const metadata = {
  title: "Sign in — Splash Hound USA",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  // Checked before anything else, and before reading the session, because
  // reading one needs the secret too. Without this the first sign of a missing
  // environment variable is a blank 500 *after* submitting the form, since
  // createSession() is the first thing that actually needs the key — which is a
  // miserable thing to debug on a deployed site.
  const problems: string[] = [];

  const secretProblem = sessionSecretProblem(process.env.SESSION_SECRET);
  if (secretProblem) problems.push(secretProblem);

  if (!(await hasAnyAccount())) {
    problems.push(
      "There are no accounts yet, or the database cannot be reached, so nobody can sign in.",
    );
  }

  if (problems.length > 0) {
    return (
      <div className="adm-login">
        <div className="adm-login-card">
          <h1 className="adm-h1">Sign-in is not set up yet</h1>
          {problems.map((p) => (
            <p className="adm-err" key={p}>
              {p}
            </p>
          ))}
          <p className="adm-lede">
            A missing SESSION_SECRET is an environment variable on the host, and needs a redeploy
            after you add it. Missing accounts are not: create the first one from a terminal with{" "}
            <code>npm run admin add you@example.com</code>, which writes straight to the database
            and works immediately.
          </p>
        </div>
      </div>
    );
  }

  if (await getSession()) redirect("/admin");

  return (
    <div className="adm-login">
      <div className="adm-login-card">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
