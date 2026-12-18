import test from "node:test";
import assert from "node:assert/strict";
import { readingError, range, summary } from "../rules.js";
const check = (value, slot = 0, day = "2024-02-29") =>
  readingError({ value, slot, day });
test("inclusive glucose boundaries", () => {
  for (const v of [40, 600]) assert.equal(check(v), undefined);
  for (const v of [39, 601, 45.5, "90", null, undefined, ""])
    assert.ok(check(v));
});
test("reject invalid slots, impossible dates and future days", () => {
  for (const s of [-1, 4, 1.2, "2"]) assert.ok(check(80, s));
  for (const day of ["2023-02-29", "9999-12-31", "bad"])
    assert.ok(check(80, 1, day));
});
test("daily and month to date are inclusive", () => {
  assert.deepEqual(range("2024-02-12", "daily"), ["2024-02-12", "2024-02-12"]);
  assert.deepEqual(range("2024-02-12", "mtd"), ["2024-02-01", "2024-02-12"]);
});
test("previous month handles January and leap years", () => {
  assert.deepEqual(range("2024-01-05", "monthly"), [
    "2023-12-01",
    "2023-12-31",
  ]);
  assert.deepEqual(range("2024-03-13", "monthly"), [
    "2024-02-01",
    "2024-02-29",
  ]);
});
test("summary rounds the mean and preserves empty state", () => {
  assert.deepEqual(summary([89, 100, 100].map((value) => ({ value }))), {
    count: 3,
    lowest: 89,
    highest: 100,
    average: 96.3,
  });
  assert.deepEqual(summary([]), {
    count: 0,
    average: null,
    highest: null,
    lowest: null,
  });
});
