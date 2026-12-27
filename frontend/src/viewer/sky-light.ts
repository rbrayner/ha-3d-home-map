// What shines through the windows onto the floors: the sun by day, and the moon at night. The moon is weaker and
// blue. Its light follows its phase. A real moon is about 400,000 times weaker than the sun: here it is just visible.

import { moonLit, type MoonNow } from "../moon-path.ts";

export interface SkyLight {
  azimuth: number;
  elevation: number;
  /** 1 = the sun high in a clear sky. */
  strength: number;
  color: readonly [number, number, number];
}

type Place = { azimuth: number; elevation: number };

/** A lower sun or moon would send its light too flat. */
const LOWEST = 2;
const CLOUDED = 0.97;
const SUN = [1, 0.72, 0.36] as const;
const MOON = [0.4, 0.62, 1] as const;
const FULL_MOON = 0.5;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** `sun`: null when Home Assistant does not know it. Then it is not known if it is night. */
export function skyLight(sun: Place | null, moon: Pick<MoonNow, "azimuth" | "elevation" | "phase"> | null, cloud: number): SkyLight | null {
  if (!sun || cloud >= CLOUDED) return null;
  const strength = (p: Place) => Math.min(1, p.elevation / 12) * (1 - 0.8 * cloud);
  if (sun.elevation > LOWEST) return { azimuth: sun.azimuth, elevation: sun.elevation, strength: strength(sun), color: SUN };
  // from the end of the bright twilight to the dark night
  const night = clamp((-sun.elevation - 4) / 6);
  if (!moon || moon.elevation <= LOWEST) return null;
  const light = strength(moon) * FULL_MOON * moonLit(moon.phase) * night;
  return light > 0.005 ? { azimuth: moon.azimuth, elevation: moon.elevation, strength: light, color: MOON } : null;
}
