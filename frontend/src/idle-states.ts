// The card option `idle_states`: a sensor beside the symbol of an item ("Extra value at the symbol") says when the item
// is at work. A robot vacuum is "docked" while its dock washes or dries the mop, but its own text sensor knows it.

import { isUnavailable } from "./devices.ts";
import type { HassEntity } from "./types.ts";

/** A sensor -> its states without work. In each other state, the symbol is lit. */
export type IdleStates = Record<string, string[]>;

/** The option as it is in the card. A wrong one gives an error that names it. */
export function idleStates(raw: IdleStates | null | undefined): IdleStates | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("idle_states must have a list of states for each sensor");
  for (const [id, states] of Object.entries(raw)) {
    if (!id.startsWith("sensor.")) throw new Error(`idle_states.${id} must be a sensor`);
    if (!Array.isArray(states) || !states.length || !states.every((s) => typeof s === "string")) throw new Error(`idle_states.${id} must be a list of texts, in quotes`);
  }
  return raw;
}

/** Whether the sensor says that its item works. Null: the option does not have it, so the item decides. */
export function activeByState(options: IdleStates | null, st: HassEntity | undefined): boolean | null {
  const idle = st && options?.[st.entity_id];
  return idle ? !isUnavailable(st) && !idle.includes(st.state) : null;
}
