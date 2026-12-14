import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  formatPrice,
  priceRangeText,
  priceDisplay,
  startingAtText,
} from "../app/lib/prices.ts";
import { parseEmphasis, linkifyPhones } from "../app/lib/text.ts";
import { DEFAULTS } from "../app/lib/defaults.ts";

describe("price formatting", () => {
  test("whole dollars, no decimals", () => {
    assert.equal(formatPrice(18), "$18");
    assert.equal(formatPrice(35), "$35");
  });

  test("ranges use a plain hyphen, matching the existing copy", () => {
    assert.equal(priceRangeText(35, 85), "$35 - $85");
  });

  test("no upper bound collapses to one price", () => {
    assert.equal(priceRangeText(18, null), "$18");
    assert.equal(priceRangeText(18, 18), "$18");
  });
});

describe("derived strings match today's three locations", () => {
  const [selfServe, fullServe] = DEFAULTS.prices.services;

  test("prices page: self-serve keeps its bespoke override", () => {
    assert.equal(priceDisplay(selfServe), "$18 - ALL SIZES");
  });

  test("prices page: full-serve derives its range", () => {
    assert.equal(priceDisplay(fullServe), "$35 - $85");
  });

  test("services page pills", () => {
    assert.equal(startingAtText(selfServe.price_from), "STARTING AT $18");
    assert.equal(startingAtText(fullServe.price_from), "STARTING AT $35");
  });

  test("home page sentence reproduces its current wording", () => {
    const sentence =
      `Self-serve from ${formatPrice(selfServe.price_from)} or full-serve from ` +
      `${formatPrice(fullServe.price_from)} — walk-ins welcome.`;
    assert.equal(sentence, "Self-serve from $18 or full-serve from $35 — walk-ins welcome.");
  });

  test("changing one number updates every location", () => {
    const raised = { ...selfServe, price_from: 20, price_text_override: "" };
    assert.equal(priceDisplay(raised), "$20");
    assert.equal(startingAtText(raised.price_from), "STARTING AT $20");
    assert.equal(formatPrice(raised.price_from), "$20");
  });
});

describe("linkifyPhones", () => {
  test("links a dotted number mid-sentence", () => {
    const out = linkifyPhones(parseEmphasis("Call 916.642.8700 or book online."));
    assert.deepEqual(out, [
      { text: "Call ", bold: false },
      { text: "916.642.8700", bold: false, href: "tel:9166428700" },
      { text: " or book online.", bold: false },
    ]);
  });

  test("handles the parenthesised format too", () => {
    const out = linkifyPhones([{ text: "Ring (916) 642-8700 today", bold: false }]);
    assert.equal(out[1].href, "tel:9166428700");
    assert.equal(out[1].text, "(916) 642-8700");
  });

  test("preserves bold on a linked number", () => {
    const out = linkifyPhones([{ text: "916.642.8700", bold: true }]);
    assert.deepEqual(out, [{ text: "916.642.8700", bold: true, href: "tel:9166428700" }]);
  });

  test("leaves prices and ordinary text alone", () => {
    const out = linkifyPhones(parseEmphasis("Additional charge of *$5–$40* for larger breeds."));
    assert.equal(out.filter((s) => s.href).length, 0);
  });

  test("only digits reach the href", () => {
    const out = linkifyPhones([{ text: "(916) 642-8700", bold: false }]);
    assert.ok(/^tel:\d+$/.test(out[0].href ?? ""), "href must be tel: plus digits only");
  });

  test("the real full-serve note links its number", () => {
    const note = DEFAULTS.prices.services[1].notes[1];
    const out = linkifyPhones(note.segments);
    const link = out.find((s) => s.href);
    assert.equal(link?.text, "916.642.8700");
    assert.equal(link?.href, "tel:9166428700");
  });
});
