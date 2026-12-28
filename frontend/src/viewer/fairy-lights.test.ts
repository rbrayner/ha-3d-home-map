import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Mesh, MeshBasicMaterial } from "three";
import { builtinBase, type Furniture } from "../model.ts";
import { BLINK_MS, LIGHT_COLORS, WARM, WARM_WHITE } from "./blink-lights.ts";
import { ChristmasTree } from "./christmas-tree.ts";
import { FairyLights, fairyStrings } from "./fairy-lights.ts";
import { pushFurniture } from "./furniture.ts";
import { GeoBuffer, LineBuffer } from "./geo.ts";

const SIZE = { w: 2, d: 0.04, h: 0.5 };

test("the strings hang from the top, along the width, and stay in the size", () => {
  for (const { w, h } of [SIZE, { w: 0.4, h: 0.1 }, { w: 6, h: 2.4 }]) {
    const { drops, sets } = fairyStrings(w, h);
    assert.ok(drops.length >= 3);
    assert.equal(drops[0].x, -w / 2);
    assert.equal(drops.at(-1)!.x, w / 2);
    assert.ok(drops.some((d) => d.y === 0) && drops.some((d) => d.y > h * 0.2), "the strings have different lengths");
    assert.equal(sets.length, 2 * LIGHT_COLORS.length);
    assert.ok(sets.flat().length >= drops.length);
    for (const [x, y, z] of sets.flat()) assert.ok(Math.abs(x) <= w / 2 && y >= 0 && y <= h && z === 0, `${x} ${y} ${z}`);
  }
});

test("lights that hang near each other have different colors", () => {
  const { sets } = fairyStrings(2, 0.5);
  LIGHT_COLORS.forEach((_, c) => {
    const same = [...sets[c], ...sets[c + LIGHT_COLORS.length]];
    for (const a of same) for (const b of same) if (a !== b) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.13);
  });
});

test("a very large size has a limit of lights", () => {
  assert.ok(fairyStrings(50, 10).sets.flat().length <= 800);
});

test("lit strings blink in color, and dark strings ask for no frame", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  let frames = 0;
  const lights = new FairyLights(SIZE, null, () => frames++, true);
  lights.setLit(true);
  // a light that is off is not drawn: a dark point is ugly in front of a window
  const lit = () => (lights.group.children as Mesh[]).map((m) => m.visible);
  const colors = (lights.group.children as Mesh[]).filter((m) => m.visible).map((m) => `#${(m.material as MeshBasicMaterial).color.getHexString()}`);
  assert.deepEqual([...colors].sort(), [...LIGHT_COLORS].sort());
  // each color has a half that is on, and the halves change
  const first = lit();
  assert.equal(first.length, 8);
  for (let c = 0; c < 4; c++) assert.notEqual(first[c], first[c + 4]);
  const before = frames;
  mock.timers.tick(4 * BLINK_MS);
  assert.equal(frames - before, 4);
  mock.timers.tick(BLINK_MS);
  assert.deepEqual(lit(), first.map((on) => !on));
  lights.setLit(false);
  assert.ok(lit().every((on) => !on));
  const dark = frames;
  mock.timers.tick(4 * BLINK_MS);
  assert.equal(frames, dark);
  lights.dispose();
  mock.timers.reset();
});

test("the lights are in four colors, or all warm white", () => {
  const colors = (variant: string | null) => {
    const items = [new FairyLights({ ...SIZE, variant }, null, () => undefined, false), new ChristmasTree({ w: 0.8, d: 0.8, h: 1.8, variant }, null, () => undefined, false)];
    return items.map(({ group }) => [...new Set((group.children as Mesh[]).slice(0, 4).map((m) => `#${(m.material as MeshBasicMaterial).color.getHexString()}`))]);
  };
  assert.deepEqual(colors(null), [[...LIGHT_COLORS], [...LIGHT_COLORS]]);
  assert.deepEqual(colors("unknown"), colors(null));
  assert.deepEqual(colors(WARM), [[WARM_WHITE], [WARM_WHITE]]);
});

test("the wires are at the height of the item, and move with it", () => {
  const f = { id: "f", type: "fairy_lights", x: 1, z: 1, ...SIZE, rotation: 0 } as Furniture;
  const span = (base: number) => {
    const lines = new LineBuffer();
    pushFurniture(new GeoBuffer(), lines, new GeoBuffer(), f, base);
    const ys = lines.p.filter((_, i) => i % 3 === 1);
    return [Math.min(...ys), Math.max(...ys)].map((v) => +v.toFixed(3));
  };
  assert.equal(builtinBase(f), 1.6);
  assert.deepEqual(span(1.6), [1.6, 2.1]);
  assert.deepEqual(span(0.4), [0.4, 0.9]);
});
