import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURES, hasFeature, unlockedFeatures } from "./features.ts";

test("features come from installed packs that list them; unknown names are ignored", () => {
  assert.deepEqual([...unlockedFeatures([])], ["time_travel"]);
  const packs = [{ features: ["weather", "teleport"] }, { features: undefined }, { features: ["camera_cockpit"] }];
  assert.deepEqual([...unlockedFeatures(packs)].sort(), ["camera_cockpit", "time_travel", "weather"]);
  assert.equal(hasFeature("screens", [{ features: ["screens"] }]), true);
  assert.equal(hasFeature("screens", [{ features: ["screens"] }]), true);
  assert.equal(hasFeature("weather", [{ features: ["weather"] }]), true);
  assert.equal(hasFeature("camera_cockpit", [{ features: ["weather"] }]), false);
});

test("time travel has no lock, and the other add-ons keep theirs", () => {
  assert.equal(hasFeature("time_travel", []), true);
  for (const feature of FEATURES) if (feature !== "time_travel") assert.equal(hasFeature(feature, []), false, feature);
});


test("an unreleased add-on shows only to whoever has its pack", async () => {
  const { released, UNRELEASED } = await import("./features.ts");
  const { setPacks } = await import("./packs.ts");
  assert.ok(!UNRELEASED.includes("diagnostics"));
  setPacks([]);
  assert.equal(released("diagnostics"), true);
  assert.equal(released("auto_pro"), true);
  // Pool Pro is not released: hidden, unless the module is installed
  assert.equal(released("pool"), false);
  setPacks([{ id: "mastershort.pro_pool", name: "Pro: Pool Pro", items: [], features: ["pool"] } as never]);
  assert.equal(released("pool"), true);
  setPacks([]);
});
