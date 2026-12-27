import assert from "node:assert/strict";
import { test } from "node:test";
import { skyLight } from "./sky-light.ts";

const noon = { azimuth: 180, elevation: 40 };
const night = { azimuth: 300, elevation: -30 };
const full = { azimuth: 90, elevation: 40, phase: 0.5 };

test("by day the sun lights the floor, also when the moon is up", () => {
  const light = skyLight(noon, full, 0)!;
  assert.deepEqual([light.azimuth, light.elevation, light.strength], [180, 40, 1]);
  assert.ok(light.color[0] > light.color[2], "warm");
  assert.equal(skyLight({ ...noon, elevation: 6 }, null, 0)!.strength, 0.5);
});

test("at night the moon lights the floor from its own place, weaker and blue", () => {
  const light = skyLight(night, full, 0)!;
  assert.deepEqual([light.azimuth, light.elevation], [90, 40]);
  assert.ok(light.color[2] > light.color[0], "blue");
  assert.ok(light.strength > 0.1 && light.strength < 0.6);
});

test("the phase, the clouds, and the height of the moon change its light", () => {
  const strength = (moon: Partial<typeof full>, cloud = 0) => skyLight(night, { ...full, ...moon }, cloud)?.strength ?? 0;
  assert.ok(Math.abs(strength({ phase: 0.25 }) / strength({}) - 0.5) < 0.01, "a half moon");
  assert.equal(strength({ phase: 0 }), 0, "a new moon");
  assert.ok(strength({}, 0.5) < strength({}));
  assert.equal(strength({}, 1), 0);
  assert.ok(strength({ elevation: 6 }) < strength({}));
  assert.equal(strength({ elevation: -5 }), 0);
});

test("the moon gets its light slowly after the sunset", () => {
  const at = (elevation: number) => skyLight({ azimuth: 270, elevation }, full, 0)?.strength ?? 0;
  assert.equal(at(1), 0);
  assert.equal(at(-3), 0);
  assert.ok(at(-6) > 0 && at(-6) < at(-12));
});

test("no light without the sun of Home Assistant, or without a moon", () => {
  assert.equal(skyLight(null, full, 0), null);
  assert.equal(skyLight(night, null, 0), null);
});
