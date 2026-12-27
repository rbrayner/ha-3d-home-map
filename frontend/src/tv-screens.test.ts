import assert from "node:assert/strict";
import { test } from "node:test";
import { sceneAt, SCENES, tvScenes, tvScreens } from "./tv-screens.ts";

const TV = "media_player.example_tv";

test("one word is for all screens, a list is for each screen", () => {
  assert.deepEqual(tvScenes("aquarium", TV), ["aquarium"]);
  assert.deepEqual(tvScenes({ [TV]: "films" }, TV), ["volcano", "desert", "castle", "space_battle", "black_hole"]);
  assert.deepEqual(tvScenes("random", TV), [...SCENES]);
});

test("without the option, or with glow, a screen keeps its plain light", () => {
  const options: Parameters<typeof tvScenes>[0][] = [null, undefined, "glow", { "media_player.other": "films" }, { [TV]: "glow" }];
  for (const option of options) assert.equal(tvScenes(option, TV), null);
});

test("a wrong option gives an error that names it", () => {
  assert.throws(() => tvScreens("film"), /tv_screens.*film.*glow.*aquarium/s);
  assert.throws(() => tvScreens({ "light.lamp": "films" }), /tv_screens\.light\.lamp/);
  assert.throws(() => tvScreens({ [TV]: "toString" }), /tv_screens/);
  assert.throws(() => tvScreens(["films"]), /tv_screens/);
  assert.equal(tvScreens(undefined), null);
});

test("by chance: each scene has its turn, and none comes twice in a row", () => {
  const minute = 60_000;
  const seen = Array.from({ length: 200 }, (_, i) => sceneAt(SCENES, TV, (i + 0.5) * minute));
  assert.deepEqual(new Set(seen), new Set(SCENES));
  seen.forEach((name, i) => assert.ok(!i || name !== seen[i - 1], `${i}: ${name}`));
  assert.equal(sceneAt(SCENES, TV, 1000), sceneAt(SCENES, TV, minute - 1));
  const other = seen.map((_, i) => sceneAt(SCENES, "media_player.other", (i + 0.5) * minute));
  assert.notDeepEqual(seen, other, "two screens show different scenes");
  assert.equal(sceneAt(["desert"], TV, 5 * minute), "desert");
});
