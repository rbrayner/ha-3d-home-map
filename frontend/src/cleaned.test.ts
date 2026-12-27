import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanedColors, cleaningOptions, DEFAULT_COLORS, type CleaningOptions } from "./cleaned.ts";
import { emptyBuilding, newFloor } from "./model.ts";
import type { Building } from "./model.ts";
import type { HassEntity } from "./types.ts";

const HOUR = 3600;
const NOW = 1_700_000_000;
const building = emptyBuilding();
building.floors = [newFloor("ground", "Ground", 0)];
building.floors[0].rooms = ["Studio", "Attic", "Café"].map((name, i) => ({ id: `r${i}`, name, area_id: null, points: [[0, 0], [1, 0], [1, 1]] })) as never;

function states(cleaned: unknown, at = "Studio", vacuum = "docked", task: string[] = []) {
  const list = [
    { entity_id: "sensor.robot", state: at, attributes: { cleaned, task_rooms: task } },
    { entity_id: "vacuum.robot", state: vacuum, attributes: {} },
  ];
  return Object.fromEntries(list.map((s) => [s.entity_id, s])) as unknown as Record<string, HassEntity>;
}
const options = (extra: Partial<CleaningOptions> = {}) => cleaningOptions({ sensor: "sensor.robot", vacuum: "vacuum.robot", ...extra })!;
const colors = (st: Record<string, HassEntity>, extra: Partial<CleaningOptions> = {}, now = NOW) => Object.fromEntries(cleanedColors(st, building, options(extra), now * 1000));

test("the floor is green after a cleaning, yellow after 12 hours, red after 24, and then without a color", () => {
  assert.deepEqual(colors(states({ Studio: NOW })), { r0: DEFAULT_COLORS.fresh });
  assert.deepEqual(colors(states({ Studio: NOW - 12 * HOUR })), { r0: DEFAULT_COLORS.middle });
  assert.deepEqual(colors(states({ Studio: NOW - 24 * HOUR })), { r0: DEFAULT_COLORS.old });
  assert.deepEqual(colors(states({ Studio: NOW - 24 * HOUR - 1 })), {});
});

test("between two colors the floor has a mix", () => {
  const mix = DEFAULT_COLORS.fresh.map((c, i) => (c + DEFAULT_COLORS.middle[i]) / 2);
  colors(states({ Studio: NOW - 6 * HOUR })).r0.forEach((c, i) => assert.ok(Math.abs(c - mix[i]) < 1e-9));
});

test("the room that the robot cleans now has its own color, but not a room that it only crosses", () => {
  assert.deepEqual(colors(states({}, "Attic", "cleaning")), { r1: DEFAULT_COLORS.now });
  assert.deepEqual(colors(states({}, "Attic", "cleaning", ["Attic"])), { r1: DEFAULT_COLORS.now });
  assert.deepEqual(colors(states({}, "Attic", "cleaning", ["Studio"])), {});
  assert.deepEqual(colors(states({}, "Attic", "returning")), {});
});

test("a cleaning after the moment of time travel does not count", () => {
  assert.deepEqual(colors(states({ Studio: NOW + HOUR })), {});
});

test("names match without case and accents, and a room can have more than one room of the robot", () => {
  assert.deepEqual(Object.keys(colors(states({ "cafe": NOW, STUDIO: NOW }))), ["r0", "r2"]);
  const rooms = { Studio: ["Desk", "Sofa"] };
  assert.deepEqual(colors(states({ Desk: NOW - 24 * HOUR, Sofa: NOW }), { rooms }), { r0: DEFAULT_COLORS.fresh });
  assert.deepEqual(colors(states({}, "Sofa", "cleaning"), { rooms }), { r0: DEFAULT_COLORS.now });
  assert.deepEqual(colors(states({ Studio: NOW }), { rooms }), {}, "the list replaces the name");
});

test("the hours and the colors are options", () => {
  assert.deepEqual(colors(states({ Studio: NOW - 2 * HOUR }), { hours: 2, colors: { old: "#ff0000" } }), { r0: [1, 0, 0] });
});

test("without the sensor, or with other values, there is no color", () => {
  assert.deepEqual(colors({}), {});
  for (const value of [undefined, null, "x", { Studio: "yesterday" }, []]) assert.deepEqual(colors(states(value)), {});
});

test("a wrong option gives a clear error", () => {
  assert.equal(cleaningOptions(undefined), null);
  assert.throws(() => cleaningOptions({} as never), /cleaning\.sensor/);
  assert.throws(() => options({ hours: 0 }), /cleaning\.hours/);
  assert.throws(() => options({ colors: { fresh: "green" } }), /cleaning\.colors\.fresh/);
  assert.throws(() => options({ vacuum: "light.x" }), /cleaning\.vacuum/);
  assert.throws(() => options({ rooms: { Studio: "Desk" } as never }), /cleaning\.rooms/);
});

test("names in each alphabet are different names", () => {
  const home = { floors: [{ rooms: ["厨房", "卧室", "Кухня", "Гостиная", "🛏"].map((name, i) => ({ id: `r${i}`, name })) }] } as unknown as Building;
  const of = (cleaned: unknown) => Object.keys(Object.fromEntries(cleanedColors(states(cleaned), home, options(), NOW * 1000)));
  assert.deepEqual(of({ 厨房: NOW }), ["r0"]);
  assert.deepEqual(of({ кухня: NOW }), ["r2"]);
  assert.deepEqual(of({ "🛏": NOW }), ["r4"]);
});

test("a browser clock that is a little behind does not hide a new cleaning", () => {
  assert.deepEqual(colors(states({ Studio: NOW + 60 })), { r0: DEFAULT_COLORS.fresh });
});

test("of two names that are the same, the newest time counts", () => {
  assert.deepEqual(colors(states({ Studio: NOW, STUDIO: NOW - 24 * HOUR })), { r0: DEFAULT_COLORS.fresh });
});

test("an unknown option gives an error", () => {
  assert.throws(() => options({ hour: 12 } as never), /cleaning\.hour /);
});
