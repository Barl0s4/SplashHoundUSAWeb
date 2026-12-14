import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  EN_DASH,
  businessToday,
  businessWeekday,
  activeOverride,
  effectiveWeek,
  upcomingClosures,
  noticeIsLive,
  formatTime,
  formatDayHours,
  formatClosureDate,
  formatShortDayLabel,
  formatDateRangeShort,
  type Hours,
  type DayHours,
} from "../app/lib/hours.ts";

/** The shop's current regular week, as it stands in app/data/hours.ts today. */
const week: DayHours[] = [
  { day: "Mon", is_closed: false, open: "10:30", close: "17:00" },
  { day: "Tue", is_closed: true, open: "10:30", close: "17:00" },
  { day: "Wed", is_closed: false, open: "10:30", close: "17:00" },
  { day: "Thu", is_closed: false, open: "10:30", close: "17:00" },
  { day: "Fri", is_closed: false, open: "10:30", close: "17:00" },
  { day: "Sat", is_closed: false, open: "09:00", close: "17:00" },
  { day: "Sun", is_closed: false, open: "09:00", close: "17:00" },
];

const thanksgivingWeek: DayHours[] = [
  { day: "Mon", is_closed: false, open: "10:30", close: "17:00" },
  { day: "Tue", is_closed: true, open: "10:30", close: "17:00" },
  { day: "Wed", is_closed: false, open: "10:30", close: "15:00" },
  { day: "Thu", is_closed: true, open: "10:30", close: "17:00" },
  { day: "Fri", is_closed: true, open: "10:30", close: "17:00" },
  { day: "Sat", is_closed: false, open: "12:00", close: "17:00" },
  { day: "Sun", is_closed: false, open: "09:00", close: "17:00" },
];

const hours: Hours = {
  week,
  overrides: [
    {
      id: "thanksgiving-2026",
      label: "Thanksgiving Hours",
      starts_on: "2026-11-23",
      ends_on: "2026-11-28",
      week: thanksgivingWeek,
      highlight_days: ["Wed", "Sat"],
    },
  ],
  closures: [
    { on: "2026-07-04", is_closed: true, open: "10:30", close: "17:00", note: "" },
    { on: "2026-09-07", is_closed: true, open: "10:30", close: "17:00", note: "" },
    { on: "2026-12-31", is_closed: false, open: "10:30", close: "15:00", note: "" },
  ],
};

/* ──────────────────────────────────────────────────────────────────────────
   Timezone. These are the cases that pass on a developer's Mac in Pacific
   time and then misreport the day in production, where the server is UTC.
   ────────────────────────────────────────────────────────────────────────── */

describe("business date in the shop's timezone", () => {
  test("00:30 Pacific in winter resolves to that Pacific day", () => {
    // 2026-12-12T08:30Z is 00:30 PST on Dec 12.
    const now = new Date("2026-12-12T08:30:00Z");
    assert.equal(businessToday(now), "2026-12-12");
  });

  test("23:30 Pacific in winter has NOT yet rolled to the next day", () => {
    // 2026-12-13T07:30Z is 23:30 PST on Dec 12. Naive UTC would say the 13th.
    const now = new Date("2026-12-13T07:30:00Z");
    assert.equal(businessToday(now), "2026-12-12");
    assert.notEqual(businessToday(now), now.toISOString().slice(0, 10));
  });

  test("late evening Pacific reports the previous UTC day", () => {
    // 2026-12-12T07:30Z is 23:30 PST on Dec 11.
    const now = new Date("2026-12-12T07:30:00Z");
    assert.equal(businessToday(now), "2026-12-11");
  });

  test("weekday follows the Pacific day, not the UTC day", () => {
    // 23:30 PST Saturday Dec 12; in UTC it is already Sunday.
    const now = new Date("2026-12-13T07:30:00Z");
    assert.equal(businessWeekday(now), "Sat");
  });

  test("handles the summer UTC-7 offset too", () => {
    assert.equal(businessToday(new Date("2026-07-04T06:30:00Z")), "2026-07-03");
    assert.equal(businessToday(new Date("2026-07-04T07:30:00Z")), "2026-07-04");
  });

  test("returns a key that exists in the week array", () => {
    const key = businessWeekday(new Date("2026-12-12T20:00:00Z"));
    assert.ok(week.some((d) => d.day === key), `no day row for ${key}`);
  });
});

/* ── Temporary hours ─────────────────────────────────────────────────────── */

describe("activeOverride", () => {
  test("applies inside the window", () => {
    assert.equal(activeOverride(hours, "2026-11-25")?.id, "thanksgiving-2026");
  });

  test("is inclusive of both end dates", () => {
    assert.equal(activeOverride(hours, "2026-11-23")?.id, "thanksgiving-2026");
    assert.equal(activeOverride(hours, "2026-11-28")?.id, "thanksgiving-2026");
  });

  test("expires on its own the day after it ends", () => {
    assert.equal(activeOverride(hours, "2026-11-29"), null);
    assert.equal(activeOverride(hours, "2026-11-22"), null);
  });

  test("the most recently started override wins when two overlap", () => {
    const overlapping: Hours = {
      ...hours,
      overrides: [
        { ...hours.overrides[0], id: "long", starts_on: "2026-11-01", ends_on: "2026-12-31" },
        { ...hours.overrides[0], id: "short", starts_on: "2026-11-23", ends_on: "2026-11-28" },
      ],
    };
    assert.equal(activeOverride(overlapping, "2026-11-25")?.id, "short");
  });

  test("no overrides at all is fine", () => {
    assert.equal(activeOverride({ ...hours, overrides: [] }, "2026-11-25"), null);
  });
});

describe("effectiveWeek", () => {
  test("returns the override week while it is active", () => {
    const { week: w, override } = effectiveWeek(hours, "2026-11-26");
    assert.equal(override?.label, "Thanksgiving Hours");
    assert.equal(w.find((d) => d.day === "Thu")?.is_closed, true);
  });

  test("falls back to regular hours with no active override", () => {
    const { week: w, override } = effectiveWeek(hours, "2026-12-12");
    assert.equal(override, null);
    assert.equal(w.find((d) => d.day === "Thu")?.is_closed, false);
  });
});

/* ── Closures: the live bug this fixes ───────────────────────────────────── */

describe("upcomingClosures", () => {
  test("drops closures that have already passed", () => {
    // Today is 12 Dec 2026. Jul 4 and Sep 7 are gone; Dec 31 remains.
    const out = upcomingClosures(hours, "2026-12-12");
    assert.deepEqual(out.map((c) => c.on), ["2026-12-31"]);
  });

  test("includes today itself", () => {
    const out = upcomingClosures(hours, "2026-09-07");
    assert.deepEqual(out.map((c) => c.on), ["2026-09-07", "2026-12-31"]);
  });

  test("sorts soonest first regardless of stored order", () => {
    const scrambled: Hours = {
      ...hours,
      closures: [hours.closures[2], hours.closures[0], hours.closures[1]],
    };
    assert.deepEqual(
      upcomingClosures(scrambled, "2026-01-01").map((c) => c.on),
      ["2026-07-04", "2026-09-07", "2026-12-31"],
    );
  });

  test("respects the limit", () => {
    assert.equal(upcomingClosures(hours, "2026-01-01", 2).length, 2);
  });
});

/* ── Notice scheduling ───────────────────────────────────────────────────── */

describe("noticeIsLive", () => {
  const base = { enabled: true, starts_on: "2026-12-15", ends_on: "2026-12-19" };

  test("hidden when switched off, even inside the window", () => {
    assert.equal(noticeIsLive({ ...base, enabled: false }, "2026-12-17"), false);
  });

  test("hidden before and after, shown inside and on the edges", () => {
    assert.equal(noticeIsLive(base, "2026-12-14"), false);
    assert.equal(noticeIsLive(base, "2026-12-15"), true);
    assert.equal(noticeIsLive(base, "2026-12-19"), true);
    assert.equal(noticeIsLive(base, "2026-12-20"), false);
  });

  test("empty dates mean no bound", () => {
    assert.equal(noticeIsLive({ enabled: true, starts_on: "", ends_on: "" }, "2030-01-01"), true);
    assert.equal(noticeIsLive({ enabled: true, starts_on: "", ends_on: "2026-12-19" }, "2026-01-01"), true);
    assert.equal(noticeIsLive({ enabled: true, starts_on: "2026-12-15", ends_on: "" }, "2030-01-01"), true);
  });
});

/* ──────────────────────────────────────────────────────────────────────────
   Formatting. These assert the output matches the strings already hardcoded
   on the site, so seeding the database cannot change what customers see.
   ────────────────────────────────────────────────────────────────────────── */

describe("formatTime", () => {
  test("matches the site's existing time strings", () => {
    assert.equal(formatTime("10:30"), "10:30 AM");
    assert.equal(formatTime("17:00"), "5:00 PM");
    assert.equal(formatTime("09:00"), "9:00 AM");
    assert.equal(formatTime("15:00"), "3:00 PM");
    assert.equal(formatTime("12:00"), "12:00 PM");
  });

  test("midnight is 12 AM, not 0 AM", () => {
    assert.equal(formatTime("00:00"), "12:00 AM");
    assert.equal(formatTime("00:30"), "12:30 AM");
  });

  test("handles the end of the day", () => {
    assert.equal(formatTime("23:59"), "11:59 PM");
  });
});

describe("formatDayHours", () => {
  test("reproduces the current regular-hours strings exactly", () => {
    assert.equal(
      formatDayHours({ is_closed: false, open: "10:30", close: "17:00" }),
      "10:30 AM – 5:00 PM",
    );
    assert.equal(
      formatDayHours({ is_closed: false, open: "09:00", close: "17:00" }),
      "9:00 AM – 5:00 PM",
    );
  });

  test('closed days render the exact literal "Closed"', () => {
    // Four render sites branch on `time === "Closed"`, so the casing matters.
    assert.equal(formatDayHours({ is_closed: true, open: "10:30", close: "17:00" }), "Closed");
  });

  test("uses an en dash, not a hyphen", () => {
    const s = formatDayHours({ is_closed: false, open: "10:30", close: "17:00" });
    assert.ok(s.includes(EN_DASH), "separator should be an en dash");
    assert.ok(!s.includes(" - "), "separator should not be a plain hyphen");
  });
});

describe("date labels", () => {
  test("formatClosureDate matches the current specialHours strings", () => {
    assert.equal(formatClosureDate("2026-07-04"), "Sat, Jul 4, 2026");
    assert.equal(formatClosureDate("2026-09-07"), "Mon, Sep 7, 2026");
    assert.equal(formatClosureDate("2026-12-31"), "Thu, Dec 31, 2026");
  });

  test("formatShortDayLabel matches the current notice rows", () => {
    assert.equal(formatShortDayLabel("2026-12-18"), "12/18 Fri");
    assert.equal(formatShortDayLabel("2026-12-19"), "12/19 Sat");
  });

  test("the calendar date is never shifted by the host timezone", () => {
    // A UTC-midnight date must not slip to the previous day.
    assert.equal(formatClosureDate("2026-01-01"), "Thu, Jan 1, 2026");
  });
});

describe("formatDateRangeShort", () => {
  test("reproduces the old Thanksgiving card title range", () => {
    assert.equal(formatDateRangeShort("2026-11-23", "2026-11-28"), "11/23 - 11/28");
  });

  test("collapses a single-day range", () => {
    assert.equal(formatDateRangeShort("2026-12-18", "2026-12-18"), "12/18");
  });

  test("drops leading zeros the way the original did", () => {
    assert.equal(formatDateRangeShort("2026-07-04", "2026-09-07"), "7/4 - 9/7");
  });
});
