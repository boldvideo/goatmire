import { test } from "node:test";
import assert from "node:assert/strict";
import { isReleased } from "@/lib/release";

const now = Date.parse("2026-12-07T12:00:00Z");

test("a past publish date is out", () => {
  assert.equal(isReleased("2026-11-25T09:39:00", now), true);
});

test("a future publish date is held back", () => {
  assert.equal(isReleased("2026-12-24T10:30:00", now), false);
});

test("Bold's zoneless dates are read as UTC", () => {
  assert.equal(isReleased("2026-12-07T11:59:59", now), true);
  assert.equal(isReleased("2026-12-07T12:00:01", now), false);
});

test("an explicit zone is respected", () => {
  assert.equal(isReleased("2026-12-07T13:30:00+02:00", now), true);
  assert.equal(isReleased("2026-12-07T12:30:00Z", now), false);
});

test("a missing or unreadable date does not hide a video", () => {
  assert.equal(isReleased(null, now), true);
  assert.equal(isReleased(undefined, now), true);
  assert.equal(isReleased("soon", now), true);
});
