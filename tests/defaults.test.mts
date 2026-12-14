import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { DEFAULTS } from "../app/lib/defaults.ts";
import { contentSchemas, CONTENT_KEYS } from "../app/lib/schema.ts";
import {
  formatDayHours,
  formatClosureDate,
  upcomingClosures,
  activeOverride,
} from "../app/lib/hours.ts";
import { renderEmphasis } from "../app/lib/text.ts";

describe("seed data validates against its own schema", () => {
  for (const key of CONTENT_KEYS) {
    test(`"${key}" parses`, () => {
      const result = contentSchemas[key].safeParse(DEFAULTS[key]);
      if (!result.success) {
        assert.fail(
          `${key} failed validation:\n` +
            result.error.issues
              .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
              .join("\n"),
        );
      }
    });
  }

  test("every content key has seed data", () => {
    assert.deepEqual(Object.keys(DEFAULTS).sort(), [...CONTENT_KEYS].sort());
  });
});

/* ──────────────────────────────────────────────────────────────────────────
   The point of these: the database migration must be invisible. Each string
   below is what app/data/hours.ts and the JSX render today.
   ────────────────────────────────────────────────────────────────────────── */

describe("regular hours render exactly as they do today", () => {
  test("matches the current `hours` export line for line", () => {
    const rendered = DEFAULTS.hours.week.map((d) => ({ day: d.day, time: formatDayHours(d) }));
    assert.deepEqual(rendered, [
      { day: "Mon", time: "10:30 AM – 5:00 PM" },
      { day: "Tue", time: "Closed" },
      { day: "Wed", time: "10:30 AM – 5:00 PM" },
      { day: "Thu", time: "10:30 AM – 5:00 PM" },
      { day: "Fri", time: "10:30 AM – 5:00 PM" },
      { day: "Sat", time: "9:00 AM – 5:00 PM" },
      { day: "Sun", time: "9:00 AM – 5:00 PM" },
    ]);
  });
});

describe("the Thanksgiving override reproduces the old array", () => {
  test("matches the former `ThanksgivingHours` export", () => {
    const o = activeOverride(DEFAULTS.hours, "2026-11-25");
    assert.ok(o, "override should cover 2026-11-25");
    assert.deepEqual(
      o.week.map((d) => ({ day: d.day, time: formatDayHours(d) })),
      [
        { day: "Mon", time: "10:30 AM – 5:00 PM" },
        { day: "Tue", time: "Closed" },
        { day: "Wed", time: "10:30 AM – 3:00 PM" },
        { day: "Thu", time: "Closed" },
        { day: "Fri", time: "Closed" },
        { day: "Sat", time: "12:00 PM – 5:00 PM" },
        { day: "Sun", time: "9:00 AM – 5:00 PM" },
      ],
    );
  });

  test("carries over the hand-maintained highlight days", () => {
    assert.deepEqual(activeOverride(DEFAULTS.hours, "2026-11-25")?.highlight_days, ["Wed", "Sat"]);
  });

  test("is inert now that it has passed", () => {
    assert.equal(activeOverride(DEFAULTS.hours, "2026-12-12"), null);
  });
});

describe("closures reproduce the old specialHours labels", () => {
  test("all three render with their original date strings", () => {
    const rendered = DEFAULTS.hours.closures.map((c) => ({
      date: formatClosureDate(c.on),
      time: formatDayHours(c),
    }));
    assert.deepEqual(rendered, [
      { date: "Sat, Jul 4, 2026", time: "Closed" },
      { date: "Mon, Sep 7, 2026", time: "Closed" },
      { date: "Thu, Dec 31, 2026", time: "10:30 AM – 3:00 PM" },
    ]);
  });

  test("only Dec 31 is still advertised as upcoming", () => {
    // The live bug: today the site lists all three, two of them months past.
    assert.deepEqual(
      upcomingClosures(DEFAULTS.hours, "2026-12-12").map((c) => formatClosureDate(c.on)),
      ["Thu, Dec 31, 2026"],
    );
  });
});

describe("notice keeps its current wording", () => {
  test("title, subtitle and rows are unchanged", () => {
    const n = DEFAULTS.notice;
    assert.equal(n.title, "Limited Schedule");
    assert.equal(n.subtitle, "Fri 12/18 and Sat 12/19");
    assert.deepEqual(n.rows, [
      { label: "12/18 Fri", time: "10:30 AM – 4:00 PM" },
      { label: "12/19 Sat", time: "12:00 PM – 5:00 PM" },
    ]);
  });

  test("keeps the existing logo as its image", () => {
    assert.equal(DEFAULTS.notice.image, "/images/SplashHoundUSALogo.jpeg");
  });
});

describe("price notes round-trip to their original sentences", () => {
  test("self-serve note", () => {
    assert.equal(
      renderEmphasis(DEFAULTS.prices.services[0].notes[0].segments),
      "*No appointment necessary.* Last call is 30 minutes before closing.",
    );
  });

  test("full-serve warning note stays plain, matching the live markup", () => {
    const note = DEFAULTS.prices.services[1].notes[0];
    // The rendered page has no <strong> in this sentence, so emphasis here
    // would be a visible change rather than a migration.
    assert.equal(note.segments.some((seg) => seg.bold), false);
    assert.equal(
      renderEmphasis(note.segments),
      "Additional charge of $5–$40 for larger breeds, long hair, matted, or difficult dogs.",
    );
    assert.equal(note.sub, "We do not offer hair cutting or shaving services.");
    assert.equal(note.style, "warn");
  });

  test("the two headline prices are stored as numbers, not prose", () => {
    const [selfServe, fullServe] = DEFAULTS.prices.services;
    assert.equal(selfServe.price_from, 18);
    assert.equal(fullServe.price_from, 35);
    assert.equal(fullServe.price_to, 85);
    // The prices page keeps its bespoke string; the other two pages derive theirs.
    assert.equal(selfServe.price_text_override, "$18 - ALL SIZES");
  });
});

describe("add-ons keep their structure", () => {
  test("Specialty Shampoos is one untitled group of nine", () => {
    const card = DEFAULTS.prices.addon_cards.find((c) => c.id === "shampoos");
    assert.equal(card?.groups.length, 1);
    assert.equal(card?.groups[0].title, "");
    assert.equal(card?.groups[0].items.length, 9);
  });

  test("Other Add-Ons keeps its three sub-headings", () => {
    const card = DEFAULTS.prices.addon_cards.find((c) => c.id === "other");
    assert.deepEqual(card?.groups.map((g) => g.title), [
      "Nail Trim",
      "Teeth Brushing",
      "Anal Gland Expression",
    ]);
  });

  test("the FREE nail trim keeps its is_free flag for styling", () => {
    const nails = DEFAULTS.prices.addon_cards
      .find((c) => c.id === "other")
      ?.groups.find((g) => g.title === "Nail Trim");
    assert.equal(nails?.items[0].price_text, "FREE");
    assert.equal(nails?.items[0].is_free, true);
  });
});
