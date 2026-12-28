import assert from "node:assert/strict";
import { test } from "node:test";
import { CLOUD_H, CLOUD_W, cloudField } from "./clouds.ts";

const mean = (a: Float32Array) => a.reduce((sum, v) => sum + v, 0) / a.length;

test("more cover gives more cloud, and a clear sky gives none", () => {
  const [few, half, full] = [0.2, 0.5, 1].map((cover) => mean(cloudField(cover).density));
  assert.equal(mean(cloudField(0).density), 0);
  assert.ok(few < half && half < full, `${few} ${half} ${full}`);
});

test("the clouds are at the top, and nothing is at the lower edge", () => {
  const { density } = cloudField(1);
  const row = (y: number) => mean(density.subarray(y * CLOUD_W, (y + 1) * CLOUD_W));
  assert.ok(row(4) > 3 * row(Math.round(CLOUD_H * 0.8)));
  assert.equal(row(CLOUD_H - 1), 0);
});

test("the left edge fits the right edge: the sky has no line when the view turns", () => {
  const { density } = cloudField(0.8);
  let seam = 0;
  let inside = 0;
  for (let y = 0; y < CLOUD_H; y++) {
    const at = (x: number) => density[y * CLOUD_W + x];
    seam = Math.max(seam, Math.abs(at(0) - at(CLOUD_W - 1)));
    for (let x = 1; x < CLOUD_W; x++) inside = Math.max(inside, Math.abs(at(x) - at(x - 1)));
  }
  assert.ok(seam <= inside, `${seam} at the edge, ${inside} inside`);
});
