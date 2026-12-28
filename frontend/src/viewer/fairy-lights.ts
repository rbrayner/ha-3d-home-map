// The fairy lights: strings with small lights of four colors, on a wall, a window, or a rail. A low item is a garland, and
// a high one is a curtain of lights. The wires go into the floor's geometry; the lights are in blink-lights.ts.

import type { Texture } from "three";
import { BlinkLights, LIGHT_COLORS, type Point } from "./blink-lights.ts";

/** The space between two strings, and between two lights of a string (m). */
const APART = 0.15;
const STEP = 0.1;
const RADIUS = 0.024;
/** Lights of one item: a wall of 50 m has more space between them. */
const MOST = 800;
/** The strings have different lengths, as a share of the height. */
const LENGTHS = [1, 0.62, 0.86, 0.48];

/** The strings (where each one is, and its lower end) and the lights: two sets of the four colors, which are on in
 * turns. The item starts at y = 0. */
export function fairyStrings(w: number, h: number): { drops: { x: number; y: number }[]; sets: Point[][] } {
  const wide = Math.max(1, Math.sqrt((w * h) / (APART * STEP * MOST)));
  const count = Math.max(2, Math.round(w / (APART * wide)));
  const colors = LIGHT_COLORS.length;
  const sets: Point[][] = Array.from({ length: 2 * colors }, () => []);
  const drops = Array.from({ length: count + 1 }, (_, i) => {
    const x = i === count ? w / 2 : -w / 2 + (i * w) / count;
    const y = h * (1 - LENGTHS[i % LENGTHS.length]);
    const lights = Math.max(1, Math.round((h - y) / (STEP * wide)));
    for (let k = 0; k < lights; k++) {
      // the next string starts two colors later, so the same color is never beside itself
      const color = (k + i * 2) % colors;
      const half = ((k >> 2) + (i >> 1)) % 2;
      sets[color + half * colors].push([x, h - ((k + 1) * (h - y)) / lights, 0]);
    }
    return { x, y };
  });
  return { drops, sets };
}

export class FairyLights extends BlinkLights {
  constructor(size: { w: number; h: number; variant?: string | null }, halo: Texture | null, redraw: () => void, blink: boolean, resting?: () => boolean) {
    super(fairyStrings(size.w, size.h).sets, RADIUS, size.variant, halo, redraw, blink, resting);
  }
}
