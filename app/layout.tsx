import type { Metadata } from "next";
import { Geist, Geist_Mono, Baloo_2 } from "next/font/google";
import "./globals.css";
import CookieBanner from "./components/CookieBanner";
import ScheduleNotice from "./components/ScheduleNotice";
import { readContent } from "./lib/content.ts";
import { noticeIsLive } from "./lib/hours.ts";

/*
  Pages read their content from the database, so they can no longer be frozen at
  build time. 300s is a backstop: saving in /admin revalidates the affected paths
  immediately, and this floor means the site still heals itself within five
  minutes if a path is ever missed. Set on the root layout so every route
  inherits it (the lowest value across a route's layout and page wins).

  Note: `revalidate` stays valid because `cacheComponents` is deliberately off —
  Next 16 only removes this segment config when that flag is enabled.
*/
export const revalidate = 300;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Rounded, friendly display font used for every heading site-wide.
const baloo = Baloo_2({
  variable: "--font-head",
  weight: ["600", "700", "800"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Splash Hound USA — Dog Wash & Pet Supply | Sacramento, CA",
  description:
    "Sacramento's best do-it-yourself dog wash and locally owned pet supply store. Walk-ins welcome at 1908 P St, Sacramento, CA 95811.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { data: notice, updatedAt } = await readContent("notice");

  // Switched off, or outside its scheduled window: don't render it at all, so
  // the markup never reaches the browser.
  const showNotice = noticeIsLive(notice);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${baloo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        {children}
        <CookieBanner />
        {/* Shows on every page once the cookie banner has been answered. */}
        {showNotice && (
          <ScheduleNotice
            notice={notice}
            // Editing the notice changes this, which re-shows it to everyone
            // who had already dismissed the previous version.
            version={String(updatedAt?.getTime() ?? "default")}
          />
        )}
      </body>
    </html>
  );
}
