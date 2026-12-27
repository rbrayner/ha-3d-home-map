import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Mesh, MeshBasicMaterial } from "three";
import type { HassEntity } from "../types.ts";
import { BLINK_MS, ChristmasTree, LIGHT_COLORS, treeLights, treeLit } from "./christmas-tree.ts";

const SIZE = { w: 0.85, d: 0.85, h: 1.8 };
const state = (value: string) => ({ entity_id: "switch.tree", state: value, attributes: {} }) as unknown as HassEntity;
/** The colours of the light sets, as drawn now. */
const drawn = (tree: ChristmasTree) => LIGHT_COLORS.map((_, i) => `#${((tree.group.children[i] as Mesh).material as MeshBasicMaterial).color.getHexString()}`);
const bright = (tree: ChristmasTree) => drawn(tree).map((c, i) => c === LIGHT_COLORS[i]);

function setup(blink = true, resting = () => false) {
  mock.timers.enable({ apis: ["setInterval"] });
  let frames = 0;
  const tree = new ChristmasTree(SIZE, null, () => frames++, blink, resting);
  return { tree, frames: () => frames, end: () => (tree.dispose(), mock.timers.reset()) };
}

test("the tree is lit with its outlet or light, always with nothing linked, and dark without a known state", () => {
  assert.equal(treeLit(state("on"), true), true);
  assert.equal(treeLit(undefined, false), true);
  for (const st of [state("off"), state("unavailable"), state("unknown"), undefined]) assert.equal(treeLit(st, true), false);
});

test("the lights stay in the size of the tree, and each colour has some", () => {
  for (const size of [SIZE, { w: 0.3, d: 0.5, h: 0.6 }, { w: 2, d: 2, h: 5 }]) {
    const sets = treeLights(size.w, size.d, size.h);
    assert.equal(sets.length, LIGHT_COLORS.length);
    for (const set of sets) {
      assert.ok(set.length >= 3);
      for (const [x, y, z] of set) assert.ok(Math.abs(x) <= size.w / 2 && Math.abs(z) <= size.d / 2 && y > 0 && y < size.h, `${x} ${y} ${z}`);
    }
  }
});

test("a lit tree shows half of the colours, then the other half", () => {
  const { tree, end } = setup();
  tree.setLit(true);
  assert.deepEqual(bright(tree), [true, false, true, false]);
  mock.timers.tick(BLINK_MS);
  assert.deepEqual(bright(tree), [false, true, false, true]);
  end();
});

test("a lit tree asks for two frames a second, also when it is told twice", () => {
  const { tree, frames, end } = setup();
  tree.setLit(true);
  tree.setLit(true);
  const before = frames();
  mock.timers.tick(2000);
  assert.equal(frames() - before, 4);
  end();
});

test("a dark or removed tree shows no light and asks for no frame", () => {
  const { tree, frames, end } = setup();
  tree.setLit(true);
  tree.setLit(false);
  assert.deepEqual(bright(tree), [false, false, false, false]);
  const dark = frames();
  mock.timers.tick(2000);
  assert.equal(frames(), dark);
  tree.setLit(true);
  tree.dispose();
  const removed = frames();
  mock.timers.tick(2000);
  assert.equal(frames(), removed);
  end();
});

test("with reduced motion the lights are on and do not blink", () => {
  const { tree, frames, end } = setup(false);
  tree.setLit(true);
  assert.deepEqual(bright(tree), [true, true, true, true]);
  const before = frames();
  mock.timers.tick(2000);
  assert.equal(frames(), before);
  end();
});

test("while a slow tablet rests, the lights are on and ask for no frame, and then they blink again", () => {
  let resting = false;
  const { tree, frames, end } = setup(true, () => resting);
  tree.setLit(true);
  resting = true;
  mock.timers.tick(BLINK_MS);
  assert.deepEqual(bright(tree), [true, true, true, true]);
  const before = frames();
  mock.timers.tick(10 * BLINK_MS);
  assert.equal(frames(), before);
  resting = false;
  mock.timers.tick(BLINK_MS);
  assert.equal(bright(tree).filter(Boolean).length, 2);
  end();
});
