import assert from "node:assert/strict";
import { test } from "node:test";
import { boltPaths, flashLevel, FLASH_MS, nextStrike } from "./lightning.ts";

/** The same numbers on each run. */
function random(seed = 5) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

test("the next lightning comes after some seconds, most of the time without a bolt", () => {
  const rnd = random();
  const strikes = Array.from({ length: 400 }, () => nextStrike(1000, rnd));
  for (const s of strikes) {
    assert.ok(s.at >= 1000 + 3000 && s.at <= 1000 + 12_000);
    assert.ok(s.x > 0 && s.x < 1);
  }
  const bolts = strikes.filter((s) => s.bolt).length;
  assert.ok(bolts > 80 && bolts < 180, `${bolts} of 400 have a bolt`);
  assert.notDeepEqual(strikes.find((s) => s.bolt)?.bolt, strikes.findLast((s) => s.bolt)?.bolt);
});

test("a flash starts bright, goes out, and has at most two peaks", () => {
  assert.equal(flashLevel(-1), 0);
  assert.equal(flashLevel(FLASH_MS), 0);
  const level = Array.from({ length: FLASH_MS }, (_, ms) => flashLevel(ms));
  assert.ok(level[0] > 0.6);
  assert.ok(level.every((v) => v >= 0 && v <= 1));
  const rises = level.filter((v, i) => i > 0 && v > level[i - 1] + 0.05).length;
  assert.equal(rises, 1);
});

test("a bolt goes down from the cloud, and its branches start on it and are thinner", () => {
  const [trunk, ...branches] = boltPaths(random(9));
  assert.deepEqual(trunk.points[0], [0, 0]);
  assert.equal(trunk.points.at(-1)![1], 1);
  assert.ok(trunk.points.length > 12);
  assert.ok(branches.length >= 2);
  for (const b of branches) {
    assert.ok(b.width < trunk.width);
    assert.ok(trunk.points.some(([x, y]) => x === b.points[0][0] && y === b.points[0][1]));
  }
  for (const [x] of trunk.points) assert.ok(Math.abs(x) < 0.8);
});
