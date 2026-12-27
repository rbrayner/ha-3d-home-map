import assert from "node:assert/strict";
import { test } from "node:test";
import { moonLit, moonPass, moonPhaseName, moonPosition } from "./moon-path.ts";

const BERLIN: [number, number] = [52.52, 13.405];
const SYDNEY: [number, number] = [-33.87, 151.21];

// azimuth, elevation, and phase from PyEphem 4.2, an independent library
const REFERENCE: [[number, number], number, number, number, number][] = [
  [BERLIN, Date.UTC(2026, 0, 3, 22), 134.08, 56.4, 0.519],
  [BERLIN, Date.UTC(2026, 2, 20, 3), 47.34, -19.35, 0.039],
  [BERLIN, Date.UTC(2026, 5, 21, 11), 92.78, 1.57, 0.235],
  [BERLIN, Date.UTC(2026, 8, 5, 6, 30), 202.16, 63.9, 0.785],
  [BERLIN, Date.UTC(2027, 6, 11, 15, 15), 145.95, 14.31, 0.279],
  [SYDNEY, Date.UTC(2026, 0, 3, 22), 281.66, -32.35, 0.519],
  [SYDNEY, Date.UTC(2026, 2, 20, 3), 356.13, 47.31, 0.039],
  [SYDNEY, Date.UTC(2026, 5, 21, 11), 294.14, 30.08, 0.235],
  [SYDNEY, Date.UTC(2026, 8, 5, 6, 30), 266.54, -62.93, 0.785],
];

test("the moon is where an independent library says", () => {
  for (const [place, t, azimuth, elevation, phase] of REFERENCE) {
    const p = moonPosition(t, ...place);
    const text = `${new Date(t).toISOString()} ${place}: ${JSON.stringify(p)}`;
    assert.ok(Math.abs(p.elevation - elevation) < 0.5, text);
    // a degree of azimuth gets smaller towards the zenith
    assert.ok(Math.abs(p.azimuth - azimuth) * Math.cos((elevation * Math.PI) / 180) < 0.5, text);
    assert.ok(Math.abs(p.phase - phase) < 0.01, text);
  }
});

const near = (point: { t: number } | null, t: number) => assert.ok(point && Math.abs(point.t - t) < 5 * 60_000, point ? new Date(point.t).toISOString() : "none");

test("a moon above the horizon: from its last rise to its next set, also over midnight", () => {
  const pass = moonPass(Date.UTC(2026, 11, 24, 20), ...BERLIN);
  near(pass.rise, Date.UTC(2026, 11, 24, 15, 3));
  near(pass.set, Date.UTC(2026, 11, 25, 8, 50));
  assert.equal(pass.points[0], pass.rise);
  assert.equal(pass.points.at(-1), pass.set);
  assert.ok(pass.points.every((p, i) => i === 0 || p.t > pass.points[i - 1].t));
});

test("a moon below the horizon: its next rise and set", () => {
  const pass = moonPass(Date.UTC(2026, 11, 24, 20), ...SYDNEY);
  near(pass.rise, Date.UTC(2026, 11, 25, 10, 31));
  near(pass.set, Date.UTC(2026, 11, 25, 20, 43));
});

test("near the pole the moon can stay up or down for days", () => {
  let up = 0;
  let down = 0;
  for (let day = 0; day < 28; day++) {
    const pass = moonPass(Date.UTC(2026, 5, 1 + day), 85, 15);
    if (!pass.points.length) down++;
    else if (!pass.rise && !pass.set) up++;
  }
  assert.ok(up > 0 && down > 0, `${up} ${down}`);
});

test("the phase has a name, and the part of the disc that is lit", () => {
  const names = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 0.99].map(moonPhaseName);
  assert.deepEqual(names, ["moon_new", "moon_waxing_crescent", "moon_first_quarter", "moon_waxing_gibbous", "moon_full", "moon_waning_gibbous", "moon_last_quarter", "moon_waning_crescent", "moon_new"]);
  assert.deepEqual([0, 0.25, 0.5, 0.75].map((p) => Math.round(moonLit(p) * 100)), [0, 50, 100, 50]);
});
