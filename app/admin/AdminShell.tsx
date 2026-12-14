import Link from "next/link";
import type { ReactNode } from "react";

import { signOut } from "./actions.ts";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/hours", label: "Hours" },
  { href: "/admin/notice", label: "Pop-up notice" },
  { href: "/admin/prices", label: "Prices" },
  { href: "/admin/people", label: "Who can sign in" },
] as const;

export default function AdminShell({
  email,
  current,
  children,
}: {
  email: string;
  current: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="adm-bar">
        <span className="adm-bar-title">Splash Hound USA — site editor</span>
        <div className="adm-bar-right">
          <span>{email}</span>
          <form action={signOut}>
            <button type="submit" className="adm-btn adm-btn-quiet">
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="adm-shell">
        <nav className="adm-nav" aria-label="Admin sections">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.href === current ? "page" : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {children}
      </div>
    </>
  );
}
