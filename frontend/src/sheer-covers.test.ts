import assert from "node:assert/strict";
import { test } from "node:test";
import { sheerCovers } from "./sheer-covers.ts";

test("a wrong option gives an error that names it", () => {
  assert.equal(sheerCovers(undefined), null);
  assert.deepEqual(sheerCovers({ "cover.curtain": 0.3 }), { "cover.curtain": 0.3 });
  for (const wrong of [[], "x", { "light.a": 0.3 }, { "cover.a": 30 }, { "cover.a": 0 }, { "cover.a": "0.3" }]) assert.throws(() => sheerCovers(wrong as never), /^Error: sheer_covers/, JSON.stringify(wrong));
});
