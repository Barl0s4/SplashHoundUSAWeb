import { strict as assert } from "node:assert";
import { test } from "node:test";

import { isOnList, mergeAllowlist, normalizeEmail } from "../app/lib/allowlist.ts";

test("normalizeEmail trims and lowercases", () => {
  assert.equal(normalizeEmail("  SplashHoundUsa@Gmail.com \n"), "splashhoundusa@gmail.com");
});

test("mergeAllowlist keeps the host's addresses first", () => {
  assert.deepEqual(mergeAllowlist(["boot@x.com"], ["later@x.com"]), ["boot@x.com", "later@x.com"]);
});

test("mergeAllowlist de-duplicates across the two sources", () => {
  assert.deepEqual(mergeAllowlist(["a@x.com"], ["A@X.com", "b@x.com"]), ["a@x.com", "b@x.com"]);
});

test("mergeAllowlist de-duplicates within one source", () => {
  assert.deepEqual(mergeAllowlist([], ["a@x.com", "a@x.com"]), ["a@x.com"]);
});

test("mergeAllowlist drops empty entries", () => {
  assert.deepEqual(mergeAllowlist(["", "  "], ["a@x.com"]), ["a@x.com"]);
});

test("isOnList ignores capitals and spacing", () => {
  const list = mergeAllowlist(["boot@x.com"], ["Person@X.com"]);
  assert.equal(isOnList(" PERSON@x.com ", list), true);
  assert.equal(isOnList("boot@x.com", list), true);
});

test("isOnList rejects an address that is not there", () => {
  assert.equal(isOnList("stranger@x.com", ["a@x.com"]), false);
});

test("isOnList rejects empty input, whatever the list holds", () => {
  assert.equal(isOnList("", ["a@x.com"]), false);
  assert.equal(isOnList("   ", ["a@x.com"]), false);
});

test("mergeAllowlist works with a single list", () => {
  assert.deepEqual(mergeAllowlist(["Owner@X.com"]), ["owner@x.com"]);
});
