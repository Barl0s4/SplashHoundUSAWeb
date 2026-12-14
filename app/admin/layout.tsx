import type { ReactNode } from "react";

import "../styles/admin.css";

export const metadata = {
  title: "Admin — Splash Hound USA",
  robots: { index: false, follow: false },
};

/**
 * The root layout sets `revalidate = 300` for the public site. The admin must
 * never be cached: it is per-person and it has to show what was just saved.
 */
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="adm-root">{children}</div>;
}
