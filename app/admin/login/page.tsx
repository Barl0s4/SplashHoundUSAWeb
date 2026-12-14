import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSession } from "../../lib/dal.ts";
import LoginForm from "./LoginForm.tsx";

export const metadata = {
  title: "Sign in — Splash Hound USA",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  // Already signed in? Go straight to the editor rather than asking again.
  //
  // This check belongs here and not in proxy.ts. Proxy only sees whether a
  // cookie exists, not whether it is valid, so a stale cookie would bounce
  // between /admin/login and /admin forever. getSession() verifies the
  // signature and the allowlist, so an invalid session correctly falls through
  // to the form below.
  if (await getSession()) redirect("/admin");

  return (
    <div className="adm-login">
      <div className="adm-login-card">
        <Suspense fallback={null}>
          <LoginForm allowInstant={process.env.NODE_ENV !== "production"} />
        </Suspense>
      </div>
    </div>
  );
}
