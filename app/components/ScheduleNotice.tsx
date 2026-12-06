"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "../styles/schedule-notice.css";

/* ───────────────────────────────────────────────────────────────
   EDIT THE NOTICE HERE

   ENABLED    → set to false to turn the pop-up off completely.
   NOTICE_ID  → change this string ANY time you edit the notice.
                It is what remembers "this person already saw it",
                so a new id makes the pop-up show up again.
   NOTICE     → the words on the card. Add or remove lines in
                `days` and the card resizes itself.
   ─────────────────────────────────────────────────────────────── */
const ENABLED = true;
const NOTICE_ID = "limited-schedule-2026-12-18";

const NOTICE = {
  eyebrow: "Attention",
  title: "Limited Schedule",
  subtitle: "Fri 12/18 and Sat 12/19",
  days: [
    { date: "12/18 Fri", time: "10:30 AM – 4:00 PM" },
    { date: "12/19 Sat", time: "12:00 PM – 5:00 PM" },
  ],
};

/* ─────────────────────────────────────────────────────────────── */

// Where we remember a dismissal. sessionStorage, so the notice comes
// back on their next visit but not on every page click in this one.
const DISMISS_KEY = `splash-notice-dismissed:${NOTICE_ID}`;

// Must match what CookieBanner writes / fires.
const COOKIE_KEY = "splash-cookie-consent";
const COOKIE_EVENT = "splash-cookie-update";

export default function ScheduleNotice() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  // Cookies first, then this notice: if the cookie banner has not been
  // answered yet we sit and wait for it instead of stacking on top of it.
  useEffect(() => {
    if (!ENABLED) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;

    if (localStorage.getItem(COOKIE_KEY)) {
      setOpen(true);
      return;
    }

    const show = () => setOpen(true);
    window.addEventListener(COOKIE_EVENT, show);
    return () => window.removeEventListener(COOKIE_EVENT, show);
  }, []);

  const close = useCallback(() => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setOpen(false);
  }, []);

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

  if (!open) return null;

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

        <div className="notice-logo-wrap">
          <img
            src="/images/SplashHoundUSALogo.jpeg"
            alt="Splash Hound USA — Dog Wash &amp; Pet Supply"
            className="notice-logo"
          />
        </div>

        <p className="notice-eyebrow">
          <span aria-hidden="true">🐾</span>
          <span className="notice-eyebrow-text">{NOTICE.eyebrow}</span>
          <span aria-hidden="true">🐾</span>
        </p>

        <h2 id="notice-title" className="notice-title">
          {NOTICE.title}
        </h2>
        <p className="notice-subtitle">{NOTICE.subtitle}</p>

        <ul className="notice-days">
          {NOTICE.days.map((d) => (
            <li key={d.date} className="notice-day">
              <span className="notice-day-date">{d.date}</span>
              <span className="notice-day-dash" aria-hidden="true">
                —
              </span>
              <span className="notice-day-time">{d.time}</span>
            </li>
          ))}
        </ul>

        <p className="notice-paws" aria-hidden="true">
          🐾 🐾 🐾
        </p>
      </div>
    </div>
  );
}
