import { strict as assert } from "node:assert";
import { test } from "node:test";

import { normalizeSiteUrl } from "../app/lib/siteUrl.ts";

test("production refuses a plain-http origin", () => {
  assert.throws(
    () => normalizeSiteUrl("http://splashhoundusa.com", true),
    /must start with https/,
  );
});

test("production accepts https and trims trailing slashes", () => {
  assert.equal(normalizeSiteUrl("https://splashhoundusa.com/", true), "https://splashhoundusa.com");
  assert.equal(normalizeSiteUrl("  https://splashhoundusa.com//  ", true), "https://splashhoundusa.com");
});

test("development still allows http, for localhost", () => {
  assert.equal(normalizeSiteUrl("http://localhost:3000", false), "http://localhost:3000");
});

test("a path or query is rejected — it would corrupt the sign-in link", () => {
  assert.throws(() => normalizeSiteUrl("https://splashhoundusa.com/admin", true), /just the site/);
  assert.throws(() => normalizeSiteUrl("https://site.com/?a=b", true), /just the site/);
});

test("empty and junk values are rejected rather than silently used", () => {
  assert.throws(() => normalizeSiteUrl("   ", true), /empty/);
  assert.throws(() => normalizeSiteUrl("splashhoundusa.com", true), /must start with https/);
});
