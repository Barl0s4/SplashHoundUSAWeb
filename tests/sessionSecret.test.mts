import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  MIN_SECRET_LENGTH,
  normalizeSecret,
  sessionSecretProblem,
} from "../app/lib/sessionSecret.ts";

const GOOD = "a".repeat(MIN_SECRET_LENGTH);

test("normalizeSecret leaves a clean value alone", () => {
  assert.equal(normalizeSecret(GOOD), GOOD);
});

test("normalizeSecret strips whitespace a paste leaves behind", () => {
  assert.equal(normalizeSecret(`  ${GOOD}\n`), GOOD);
});

test("normalizeSecret strips quotes meant as shell syntax", () => {
  assert.equal(normalizeSecret(`"${GOOD}"`), GOOD);
  assert.equal(normalizeSecret(`'${GOOD}'`), GOOD);
  assert.equal(normalizeSecret(` "${GOOD}" `), GOOD);
});

test("normalizeSecret does not strip a lone quote character", () => {
  assert.equal(normalizeSecret(`"${GOOD}`), `"${GOOD}`);
});

test("normalizeSecret handles undefined", () => {
  assert.equal(normalizeSecret(undefined), "");
});

test("sessionSecretProblem accepts a good secret", () => {
  assert.equal(sessionSecretProblem(GOOD), null);
  assert.equal(sessionSecretProblem(`  "${GOOD}"  `), null, "a quoted paste is still usable");
});

test("sessionSecretProblem reports a missing secret", () => {
  assert.match(String(sessionSecretProblem(undefined)), /not set/);
  assert.match(String(sessionSecretProblem("   ")), /not set/);
});

test("sessionSecretProblem reports a short secret with its length", () => {
  const short = "a".repeat(10);
  const message = String(sessionSecretProblem(short));
  assert.match(message, /10 characters/);
  assert.match(message, new RegExp(String(MIN_SECRET_LENGTH)));
});

test("sessionSecretProblem never echoes the secret", () => {
  const short = "hunter2-is-a-bad-secret";
  assert.ok(!String(sessionSecretProblem(short)).includes(short));
});
