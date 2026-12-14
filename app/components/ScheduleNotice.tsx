"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import "../styles/schedule-notice.css";
import NoticeCardBody, { type ScheduleNoticeData } from "./NoticeCardBody";

/*
  The notice content now comes from the database, edited at /admin. The server
  decides whether it is live at all (enabled, plus its show-from / show-until
  dates), so if this component is rendered it is meant to be seen.

  `version` is the row's last-saved timestamp. It is the dismissal key, which
  means editing the notice automatically shows it again to people who had
  already closed it — the job the old hand-edited NOTICE_ID string did.
*/

export type { ScheduleNoticeData };

// Must match what CookieBanner writes / fires.
const COOKIE_KEY = "splash-cookie-consent";
const COOKIE_EVENT = "splash-cookie-update";

export default function ScheduleNotice({
  notice,
  version,
}: {
  notice: ScheduleNoticeData;
  version: string;
}) {
  // The notice belongs to the storefront. /admin inherits the root layout,
  // so without this it would pop up over the editor as well.
  const pathname = usePathname();
  const onAdmin = pathname?.startsWith("/admin") ?? false;

  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  // sessionStorage, so the notice comes back on their next visit but not on
  // every page click in this one.
  const dismissKey = useMemo(() => `splash-notice-dismissed:${version}`, [version]);

  // Cookies first, then this notice: if the cookie banner has not been
  // answered yet we sit and wait for it instead of stacking on top of it.
  useEffect(() => {
    if (onAdmin) return;
    if (sessionStorage.getItem(dismissKey)) return;

    if (localStorage.getItem(COOKIE_KEY)) {
      setOpen(true);
      return;
    }

    const show = () => setOpen(true);
    window.addEventListener(COOKIE_EVENT, show);
    return () => window.removeEventListener(COOKIE_EVENT, show);
  }, [dismissKey, onAdmin]);

  const close = useCallback(() => {
    sessionStorage.setItem(dismissKey, "1");
    setOpen(false);
  }, [dismissKey]);

  // While it is open: Esc closes it, the page behind it stops scrolling,
  // and focus moves to the X (and back again on close).
  useEffect(() => {
    if (!open) return;

    lastFocused.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      lastFocused.current?.focus();
    };
  }, [open, close]);

  if (!open || onAdmin) return null;

  return (
    <div
      className="notice-overlay"
      // Clicking the dimmed area outside the card closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="notice-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-title"
      >
        <button
          ref={closeRef}
          onClick={close}
          className="notice-close"
          aria-label="Close notice"
          type="button"
        >
          &times;
        </button>

        <NoticeCardBody notice={notice} onLinkClick={close} />

      </div>
    </div>
  );
}
