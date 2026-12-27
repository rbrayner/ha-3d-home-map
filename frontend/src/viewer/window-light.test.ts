import assert from "node:assert/strict";
import { test } from "node:test";
import { lightBands, meanLight, windowPlaces } from "./window-light.ts";

const plain = (cover: number | null, slats: number | null = null) => ({ cover, slats });
const sheer = (cover: number, through = 0.3, slats: number | null = null) => ({ cover, slats, through });

test("one opaque blind: the light comes in below it, as in the original", () => {
  assert.deepEqual(lightBands([plain(null)]), [{ from: 0, to: 1, light: 1 }]);
  assert.deepEqual(lightBands([plain(0.4)]), [{ from: 0, to: 0.6, light: 1 }]);
  assert.deepEqual(lightBands([plain(1, 0.5)]), [{ from: 0, to: 0.5, light: 1 }]);
  assert.deepEqual(lightBands([plain(1)]), []);
});

test("a sheer curtain that is closed lets a part of the light in", () => {
  assert.deepEqual(lightBands([sheer(1)]), [{ from: 0, to: 1, light: 0.3 }]);
  assert.deepEqual(lightBands([sheer(0.5)]), [{ from: 0, to: 0.5, light: 1 }, { from: 0.5, to: 1, light: 0.3 }]);
  assert.deepEqual(lightBands([sheer(1, 0.3, 1)]), [{ from: 0, to: 1, light: 1 }], "open slats let all of it in");
});

test("a blackout behind the curtain stops the light, also when the curtain is open", () => {
  assert.deepEqual(lightBands([sheer(1), plain(1)]), []);
  assert.deepEqual(lightBands([plain(0), plain(1)]), []);
  assert.deepEqual(lightBands([sheer(1), plain(0)]), [{ from: 0, to: 1, light: 0.3 }]);
  assert.deepEqual(lightBands([sheer(1), plain(0.5)]), [{ from: 0, to: 0.5, light: 0.3 }]);
});

test("the mean light is for the whole window", () => {
  assert.equal(meanLight(lightBands([sheer(1), plain(0.5)])), 0.15);
  assert.equal(meanLight([]), 0);
});

test("two openings at the same place are one window", () => {
  const at = (id: string, x: number, room = "r") => ({ start: [x, 0], axis: [1, 0], width: 1.6, sill: 1, top: 2.4, opening: { id, room_id: room } });
  const [curtain, blackout, other, across] = [at("curtain", 1), at("blackout", 1.001), at("other", 4), at("across", 1, "s")];
  assert.deepEqual(windowPlaces([curtain, blackout, other, across] as never).map((p) => p.map((i) => i.opening.id)), [["curtain", "blackout"], ["other"], ["across"]]);
});
