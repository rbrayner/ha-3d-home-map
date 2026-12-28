/**
 * Pro features: unlocked by an installed, signed feature pack (a pack whose payload lists `features`).
 * The code of every feature is in the integration; the pack is the licence and carries its content.
 */
import { getPacks } from "./packs.ts";

export type Feature = "camera_cockpit" | "weather" | "screens" | "energy_pro" | "sound" | "auto_pro" | "time_travel" | "pool" | "household" | "frames" | "fridge_smart" | "fun_pets" | "fun_halloween" | "fun_winter";

/** The add-ons shown on the extensions page (sold in the shop). */
export const FEATURES: readonly Feature[] = ["camera_cockpit", "weather", "screens", "energy_pro", "sound", "auto_pro", "time_travel", "pool", "household", "frames"];
/**
 * Fun packs: free extras (0 €, anyone may give what they like) picked up in the shop by customers – not Pro add-ons,
 * shown in their own section of the extensions page and switched on and off there.
 */
export const FUN: readonly Feature[] = ["fun_pets", "fun_halloween", "fun_winter"];
/** Add-ons of the original that need no pack in this project. */
const FREE: readonly Feature[] = ["time_travel", "weather"];
/** Free features built but not released yet (no pack unlocks them; only the lab switch shows them). */
export type FreeFeature = "diagnostics" | "locate" | "room_bar";
export type Gated = Feature | FreeFeature;

/**
 * Pro add-ons (and free features) built but not released yet: they show nowhere (extensions page, teasers) unless they are
 * unlocked (the tester has the pack) or the lab switch is on (localStorage "neonplan3d.lab" = "1").
 * A release takes a feature off this list.
 */
export const UNRELEASED: readonly Gated[] = ["pool", "room_bar"];

export function labOn(): boolean {
  try {
    // "?fp3d_lab=1" in the address bar switches it on (and "=0" off) – easier than the browser console on a tablet
    const flag = new URLSearchParams(location.search).get("fp3d_lab");
    if (flag === "1") localStorage.setItem("neonplan3d.lab", "1");
    else if (flag === "0") localStorage.removeItem("neonplan3d.lab");
    return localStorage.getItem("neonplan3d.lab") === "1";
  } catch {
    return false;
  }
}

/** The parked camera projection prototype: only with its own switch ("?fp3d_projection=1", "=0" off), off by default. */
export function projectionOn(): boolean {
  try {
    const flag = new URLSearchParams(location.search).get("fp3d_projection");
    if (flag === "1") localStorage.setItem("neonplan3d.projection", "1");
    else if (flag === "0") localStorage.removeItem("neonplan3d.projection");
    return localStorage.getItem("neonplan3d.projection") === "1";
  } catch {
    return false;
  }
}

/** Whether an add-on may be shown and advertised: released, or unlocked, or the lab switch is on. */
export function released(feature: Gated): boolean {
  return !UNRELEASED.includes(feature) || (feature !== "diagnostics" && feature !== "locate" && feature !== "room_bar" && hasFeature(feature)) || labOn();
}

/**
 * Features whose living part a module of the pack brings (since 3.0.6): a pack with one of them but without a module
 * is an older release of that pack – the shop connection fetches the current one, a hand-imported file must be loaded again.
 */
export const MODULE_FEATURES: readonly Feature[] = ["frames"];

/** Whether an installed pack is such an older release without its module. */
export function packLacksModule(pack: { features?: string[]; module?: unknown }): boolean {
  return !pack.module && (pack.features ?? []).some((f) => (MODULE_FEATURES as readonly string[]).includes(f));
}

/** Features unlocked by a pack but not listed anywhere (exclusive items). */
const HIDDEN: readonly Feature[] = ["fridge_smart"];

/** Whether this frontend knows a feature key at all (an older bundle does not know newer Pro add-ons). */
export function knownFeature(key: string): boolean {
  return (FEATURES as readonly string[]).includes(key) || (HIDDEN as readonly string[]).includes(key) || (FUN as readonly string[]).includes(key);
}

/** The original project. A locked add-on links to it: only its author can unlock one. */
export const ORIGINAL_URL = "https://github.com/Mastershort/neonplan3d";

export function unlockedFeatures(packs: readonly { features?: string[] }[] = getPacks()): Set<Feature> {
  const out = new Set<Feature>(FREE);
  for (const p of packs) for (const f of p.features ?? []) if (knownFeature(f)) out.add(f as Feature);
  return out;
}

export function hasFeature(feature: Feature, packs?: readonly { features?: string[] }[]): boolean {
  return unlockedFeatures(packs).has(feature);
}
