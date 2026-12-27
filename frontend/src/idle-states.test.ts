import assert from "node:assert/strict";
import { test } from "node:test";
import { activeByState, idleStates } from "./idle-states.ts";
import type { HassEntity } from "./types.ts";

const OPTIONS = { "sensor.robot_text": ["On the dock", "Charged"] };
const sensor = (state: string, entity_id = "sensor.robot_text") => ({ entity_id, state, attributes: {} }) as unknown as HassEntity;

test("a symbol is lit in each state that is not in the list", () => {
  assert.equal(activeByState(OPTIONS, sensor("Drying the mop")), true);
  assert.equal(activeByState(OPTIONS, sensor("On the dock")), false);
  assert.equal(activeByState(OPTIONS, sensor("Charged")), false);
});

test("without a signal it is not lit", () => {
  for (const state of ["unavailable", "unknown"]) assert.equal(activeByState(OPTIONS, sensor(state)), false, state);
});

test("a sensor that is not in the option decides nothing", () => {
  assert.equal(activeByState(OPTIONS, sensor("Drying the mop", "sensor.other")), null);
  assert.equal(activeByState(null, sensor("Drying the mop")), null);
  assert.equal(activeByState(OPTIONS, undefined), null);
});

test("a wrong option gives an error that names it", () => {
  assert.equal(idleStates(undefined), null);
  assert.deepEqual(idleStates(OPTIONS), OPTIONS);
  for (const wrong of [[], "x", { "vacuum.a": ["docked"] }, { "sensor.a": "docked" }, { "sensor.a": [] }, { "sensor.a": [false] }]) {
    assert.throws(() => idleStates(wrong as never), /^Error: idle_states/, JSON.stringify(wrong));
  }
});
