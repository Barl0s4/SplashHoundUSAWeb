import { strict as assert } from "node:assert";
import { test } from "node:test";

import { describeIssue, describeIssuePath } from "../app/lib/issues.ts";

test("a weekday in the normal week is named, not numbered", () => {
  assert.equal(describeIssuePath(["week", 0, "close"]), "Monday");
  assert.equal(describeIssuePath(["week", 6, "open"]), "Sunday");
});

test("the full sentence reads like English", () => {
  assert.equal(
    describeIssue(["week", 0, "close"], "Closing time has to be after the opening time."),
    "Monday: Closing time has to be after the opening time.",
  );
});

test("temporary hours are numbered from 1, and name their day", () => {
  assert.equal(describeIssuePath(["overrides", 0, "label"]), "Temporary hours #1 (name)");
  assert.equal(describeIssuePath(["overrides", 1, "ends_on"]), "Temporary hours #2 (last day)");
  assert.equal(describeIssuePath(["overrides", 0, "week", 2, "close"]), "Temporary hours #1, Wednesday");
});

test("special days and services are numbered from 1", () => {
  assert.equal(describeIssuePath(["closures", 2, "close"]), "Special day #3");
  assert.equal(describeIssuePath(["services", 0, "price_from"]), "Service #1");
});

test("an unknown field falls back to its own name rather than a number soup", () => {
  assert.equal(describeIssuePath(["title"]), "title");
  assert.equal(describeIssuePath([]), "");
  assert.equal(describeIssue([], "Something went wrong."), "Something went wrong.");
});

test("a day index out of range does not produce undefined", () => {
  assert.equal(describeIssuePath(["week", 99, "close"]), "Weekly hours");
});
