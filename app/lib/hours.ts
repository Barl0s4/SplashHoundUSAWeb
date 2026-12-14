/**
 * Business-hours logic for Splash Hound USA.
 *
 * This module is deliberately dependency-free and side-effect-free so it can be
 * unit-tested in plain Node (see tests/hours.test.ts). Do not import `server-only`,
 * the database, or any Next.js API here.
 *
 * TIMEZONE: the shop is in Sacramento. Production servers run in UTC, so a bare
 * `new Date().getDay()` is wrong for up to 8 hours a day — around midnight it reports
 * tomorrow. Every "what day is it" decision in here goes through Intl with an
 * explicit timeZone. Dates are handled as "YYYY-MM-DD" strings, which compare
 * lexicographically in the same order they compare chronologically, so range checks
 * need no Date arithmetic and have no DST edge cases.
 */

export const BUSINESS_TZ = "America/Los_Angeles";

/** En dash, matching the time ranges already used across the site's copy. */
export const EN_DASH = "–";

export const DAY_KEYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

/** A calendar date as "YYYY-MM-DD". */
export type IsoDate = string;
/** A wall-clock time as 24-hour "HH:MM". */
export type Hhmm = string;

export type DayHours = {
  day: DayKey;
  is_closed: boolean;
  open: Hhmm;
  close: Hhmm;
};

export type HoursOverride = {
  id: string;
  /** Shown as the card heading, e.g. "Thanksgiving Hours". */
  label: string;
  starts_on: IsoDate;
  ends_on: IsoDate;
  week: DayHours[];
  /** Days to visually emphasise, replacing the old hand-edited `specialDays`. */
  highlight_days: DayKey[];
};

export type Closure = {
  on: IsoDate;
  is_closed: boolean;
  open: Hhmm;
  close: Hhmm;
  note: string;
};

export type Hours = {
  week: DayHours[];
  overrides: HoursOverride[];
  closures: Closure[];
};

/* ── "now", in the shop's timezone ─────────────────────────────────────── */

function zonedParts(now: Date, timeZone: string): Record<string, string> {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const out: Record<string, string> = {};
  for (const part of fmt.formatToParts(now)) out[part.type] = part.value;
  return out;
}

/** Today's date in the shop's timezone, as "YYYY-MM-DD". */
export function businessToday(now: Date = new Date()): IsoDate {
  const p = zonedParts(now, BUSINESS_TZ);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Today's weekday in the shop's timezone, as one of DAY_KEYS. */
export function businessWeekday(now: Date = new Date()): DayKey {
  return zonedParts(now, BUSINESS_TZ).weekday as DayKey;
}

/* ── Which hours apply ─────────────────────────────────────────────────── */

/**
 * The temporary-hours block covering `today`, or null if none does.
 * If two overlap, the one that started most recently wins, so a newly added
 * override takes precedence over a longer-running one.
 */
export function activeOverride(
  hours: Hours,
  today: IsoDate = businessToday(),
): HoursOverride | null {
  const covering = hours.overrides
    .filter((o) => o.starts_on <= today && today <= o.ends_on)
    .sort((a, b) => b.starts_on.localeCompare(a.starts_on));
  return covering[0] ?? null;
}

/**
 * The week to actually render, plus the override it came from (null = regular hours).
 * This replaces commenting the `ThanksgivingHours` block in and out by hand.
 */
export function effectiveWeek(
  hours: Hours,
  today: IsoDate = businessToday(),
): { week: DayHours[]; override: HoursOverride | null } {
  const override = activeOverride(hours, today);
  return { week: override ? override.week : hours.week, override };
}

/**
 * Closures from today onwards, soonest first. Past entries drop out on their own,
 * which is the bug in the current `specialHours` list: because its dates are
 * pre-formatted display strings, nothing can filter them, so Jul 4 and Sep 7 2026
 * are still being advertised as "upcoming".
 */
export function upcomingClosures(
  hours: Hours,
  today: IsoDate = businessToday(),
  limit = 6,
): Closure[] {
  return hours.closures
    .filter((c) => c.on >= today)
    .sort((a, b) => a.on.localeCompare(b.on))
    .slice(0, limit);
}

/** Whether a stored notice should be visible today. Empty dates mean "no bound". */
export function noticeIsLive(
  notice: { enabled: boolean; starts_on: string; ends_on: string },
  today: IsoDate = businessToday(),
): boolean {
  if (!notice.enabled) return false;
  if (notice.starts_on && today < notice.starts_on) return false;
  if (notice.ends_on && today > notice.ends_on) return false;
  return true;
}

/* ── Display formatting ────────────────────────────────────────────────── */

/** "10:30" -> "10:30 AM", "17:00" -> "5:00 PM", "00:30" -> "12:30 AM". */
export function formatTime(hhmm: Hhmm): string {
  const [rawH, rawM = "00"] = hhmm.split(":");
  const h = Number(rawH);
  if (!Number.isFinite(h)) return hhmm;
  const period = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${rawM.padStart(2, "0")} ${period}`;
}

/** "10:30 AM – 5:00 PM", or "Closed". Matches the site's existing strings exactly. */
export function formatDayHours(day: Pick<DayHours, "is_closed" | "open" | "close">): string {
  if (day.is_closed) return "Closed";
  return `${formatTime(day.open)} ${EN_DASH} ${formatTime(day.close)}`;
}

/**
 * "2026-07-04" -> "Sat, Jul 4, 2026", matching the format currently hardcoded in
 * `specialHours`. Formatted in UTC against a UTC-constructed date so the calendar
 * date is never shifted by the runtime's own timezone.
 */
export function formatClosureDate(iso: IsoDate): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "12/18 Fri" — the short label style used by the pop-up notice rows. */
export function formatShortDayLabel(iso: IsoDate): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
  }).format(new Date(Date.UTC(y, m - 1, d)));
  return `${m}/${d} ${weekday}`;
}

/**
 * "2026-11-23", "2026-11-28" -> "11/23 - 11/28", the range style used in the
 * old hardcoded "Thanksgiving Hours 11/23 - 11/28" card title. A single-day
 * range collapses to one date.
 */
export function formatDateRangeShort(start: IsoDate, end: IsoDate): string {
  const short = (iso: IsoDate) => {
    const [, m, d] = iso.split("-").map(Number);
    return m && d ? `${m}/${d}` : iso;
  };
  return start === end ? short(start) : `${short(start)} - ${short(end)}`;
}
