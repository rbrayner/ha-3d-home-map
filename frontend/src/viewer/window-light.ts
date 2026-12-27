// The light that a window lets in, behind all of its blinds and curtains. A plan can have two openings at the same
// place: a curtain inside and a blackout outside. The light must pass both. A thin fabric
// lets a part of the light in also when it is closed (sheer-covers.ts).

import type { OpeningInfo } from "./build.ts";
import { lightCover, type OpeningState } from "./openings.ts";

type Cover = Pick<OpeningState, "cover" | "slats" | "through">;

/** A part of the height of a window (0 = its sill, 1 = its top), and how much of the light comes in there. */
export interface LightBand {
  from: number;
  to: number;
  light: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The lower end of a cover, and the light through it. A cover comes down from the top. */
function layer(st: Cover): { end: number; light: number } {
  // an opaque blind with open slats counts as a shorter one, as in the original
  if (!st.through) return { end: 1 - lightCover(st), light: 0 };
  return { end: 1 - clamp(st.cover ?? 0), light: st.through + (1 - st.through) * clamp(st.slats ?? 0) };
}

/** The bands of a window with light, from its sill up. `covers` are all of its blinds and curtains. */
export function lightBands(covers: readonly Cover[]): LightBand[] {
  const layers = covers.map(layer);
  const ends = [...new Set([0, 1, ...layers.map((l) => l.end)])].sort((a, b) => a - b);
  return ends
    .slice(1)
    .map((to, i) => ({ from: ends[i], to, light: layers.reduce((light, l) => (l.end < to ? light * l.light : light), 1) }))
    .filter((band) => band.light > 0);
}

/** The light of the whole window: 0 = none, 1 = as without a cover. */
export const meanLight = (bands: readonly LightBand[]): number => bands.reduce((sum, b) => sum + (b.to - b.from) * b.light, 0);

/** The openings of each window: a curtain and a blackout at the same place are one window. */
export function windowPlaces(infos: readonly OpeningInfo[]): OpeningInfo[][] {
  const places = new Map<string, OpeningInfo[]>();
  for (const info of infos) {
    const key = [info.opening.room_id, ...[...info.start, ...info.axis, info.width, info.sill, info.top].map((n) => Math.round(n * 50))].join();
    places.set(key, [...(places.get(key) ?? []), info]);
  }
  return [...places.values()];
}
