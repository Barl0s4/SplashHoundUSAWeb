import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { parseEmphasis, renderEmphasis, plain } from "../app/lib/text.ts";

describe("parseEmphasis", () => {
  test("plain text is one unbolded segment", () => {
    assert.deepEqual(parseEmphasis("We-Do-It"), [{ text: "We-Do-It", bold: false }]);
  });

  test("bold at the start, as in the existing notes", () => {
    assert.deepEqual(parseEmphasis("*No appointment necessary.* Last call is 30 minutes before closing."), [
      { text: "No appointment necessary.", bold: true },
      { text: " Last call is 30 minutes before closing.", bold: false },
    ]);
  });

  test("bold in the middle, which the old shape could not express", () => {
    assert.deepEqual(
      parseEmphasis("Additional charge of *$5–$40* for larger breeds, long hair, matted, or difficult dogs."),
      [
        { text: "Additional charge of ", bold: false },
        { text: "$5–$40", bold: true },
        { text: " for larger breeds, long hair, matted, or difficult dogs.", bold: false },
      ],
    );
  });

  test("several bold runs in one line", () => {
    assert.deepEqual(parseEmphasis("*a* and *b*"), [
      { text: "a", bold: true },
      { text: " and ", bold: false },
      { text: "b", bold: true },
    ]);
  });

  test("a stray asterisk stays literal and does not swallow the sentence", () => {
    assert.deepEqual(parseEmphasis("5 * 4 is twenty"), [{ text: "5 * 4 is twenty", bold: false }]);
    assert.deepEqual(parseEmphasis("ends with *"), [{ text: "ends with *", bold: false }]);
  });

  test("empty emphasis is literal", () => {
    assert.deepEqual(parseEmphasis("a ** b"), [{ text: "a ** b", bold: false }]);
  });

  test("empty input yields no segments", () => {
    assert.deepEqual(parseEmphasis(""), []);
  });
});

describe("renderEmphasis", () => {
  test("round-trips the mid-sentence case", () => {
    const src = "Additional charge of *$5–$40* for larger breeds.";
    assert.equal(renderEmphasis(parseEmphasis(src)), src);
  });

  test("round-trips a leading bold run", () => {
    const src = "*By appointment.* Call 916.642.8700 or book online.";
    assert.equal(renderEmphasis(parseEmphasis(src)), src);
  });

  test("plain() helper matches a parse of the same text", () => {
    assert.deepEqual(plain("hello"), parseEmphasis("hello"));
  });
});
