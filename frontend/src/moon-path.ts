// Where the moon is, from the date and the place of the home, with no request to any host. The formulas are the
// main terms of Jean Meeus, "Astronomical Algorithms", chapter 47: good to about 0.3 degrees.

export interface MoonPoint {
  /** Degrees clockwise from north. */
  azimuth: number;
  /** Degrees above the horizon, below it negative. */
  elevation: number;
  /** Milliseconds since the epoch. */
  t: number;
}

export interface MoonNow extends MoonPoint {
  /** 0 new moon, 0.25 first quarter, 0.5 full moon, 0.75 last quarter. */
  phase: number;
}

/** One way of the moon over the home. */
export interface MoonPass {
  /** Every 10 minutes above the horizon, with the rise and the set as the first and last. Empty: it does not rise. */
  points: MoonPoint[];
  /** Null near the poles, where the moon can stay up or down for days. */
  rise: MoonPoint | null;
  set: MoonPoint | null;
}

const RAD = Math.PI / 180;
const STEP = 10 * 60_000;
/** The time between two rises is about 24 h 50 min, and longer far from the equator. */
const REACH = 27 * 3600_000;
/** The refraction and the radius of the disc, as for the sun. */
const HORIZON = -0.833;
const EARTH_KM = 6378.14;

const sin = (deg: number) => Math.sin(deg * RAD);
const cos = (deg: number) => Math.cos(deg * RAD);
const turn = (deg: number) => ((deg % 360) + 360) % 360;

/** Whether a moon at this height is in the sky: its upper edge is above the horizon. */
export const moonUp = (elevation: number): boolean => elevation > HORIZON;

/** The part of the disc that is lit: 0 new moon, 1 full moon. */
export const moonLit = (phase: number): number => (1 - cos(phase * 360)) / 2;

const PHASES = ["moon_new", "moon_waxing_crescent", "moon_first_quarter", "moon_waxing_gibbous", "moon_full", "moon_waning_gibbous", "moon_last_quarter", "moon_waning_crescent"] as const;
/** A new moon, a quarter, and a full moon have their name for a bit more than a day. */
const NAMED = 0.02;

/** The key of its name in i18n.ts. */
export function moonPhaseName(phase: number): (typeof PHASES)[number] {
  const quarter = Math.round(phase * 4);
  if (Math.abs(phase - quarter / 4) < NAMED) return PHASES[(quarter % 4) * 2];
  return PHASES[Math.floor(phase * 4) * 2 + 1];
}

export function moonPosition(t: number, lat: number, lon: number): MoonNow {
  const days = t / 86_400_000 + 2440587.5 - 2451545;
  const T = days / 36525;
  const L = 218.3164477 + 481267.88123421 * T; // the mean longitude of the moon
  const D = 297.8501921 + 445267.1114034 * T; // its distance from the sun
  const M = 357.5291092 + 35999.0502909 * T; // the anomaly of the sun
  const N = 134.9633964 + 477198.8675055 * T; // the anomaly of the moon
  const F = 93.272095 + 483202.0175233 * T; // its distance from the node
  const lambda =
    L +
    6.288774 * sin(N) +
    1.274027 * sin(2 * D - N) +
    0.658314 * sin(2 * D) +
    0.213618 * sin(2 * N) -
    0.185116 * sin(M) -
    0.114332 * sin(2 * F) +
    0.058793 * sin(2 * D - 2 * N) +
    0.057066 * sin(2 * D - M - N) +
    0.053322 * sin(2 * D + N) +
    0.045758 * sin(2 * D - M) -
    0.040923 * sin(M - N) -
    0.03472 * sin(D) -
    0.030383 * sin(M + N);
  const beta = 5.128122 * sin(F) + 0.280602 * sin(N + F) + 0.277693 * sin(N - F) + 0.173237 * sin(2 * D - F) + 0.055413 * sin(2 * D - N + F) + 0.046271 * sin(2 * D - N - F);
  const km = 385000.56 - 20905.355 * cos(N) - 3699.111 * cos(2 * D - N) - 2955.968 * cos(2 * D) - 569.925 * cos(2 * N);
  const sun = 280.46646 + 36000.76983 * T + 1.9146 * sin(M) + 0.02 * sin(2 * M);
  // from the ecliptic to the equator, then to the horizon of the home
  const eps = 23.439291 - 0.0130042 * T;
  const ra = Math.atan2(sin(lambda) * cos(eps) - Math.tan(beta * RAD) * sin(eps), cos(lambda)) / RAD;
  const dec = Math.asin(sin(beta) * cos(eps) + cos(beta) * sin(eps) * sin(lambda)) / RAD;
  const hour = 280.46061837 + 360.98564736629 * days + lon - ra;
  const seen = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)) / RAD;
  const azimuth = turn(Math.atan2(sin(hour), cos(hour) * sin(lat) - Math.tan(dec * RAD) * cos(lat)) / RAD + 180);
  // the moon is so near that it stands up to one degree lower than from the middle of the earth
  const elevation = seen - Math.asin((EARTH_KM / km) * cos(seen)) / RAD;
  return { azimuth, elevation, t, phase: turn(lambda - sun) / 360 };
}

/** The way that the moon is on at the moment `t`, or, while it is below the horizon, its next one. */
export function moonPass(t: number, lat: number, lon: number): MoonPass {
  const at = (ms: number): MoonPoint => {
    const { azimuth, elevation } = moonPosition(ms, lat, lon);
    return { azimuth, elevation, t: ms };
  };
  const isUp = (ms: number) => moonUp(moonPosition(ms, lat, lon).elevation);
  /** The first moment from `from` on, in one direction, when the moon is up (or down), or null. */
  const change = (from: number, direction: 1 | -1, up: boolean): MoonPoint | null => {
    for (let ms = from; Math.abs(ms - from) <= REACH; ms += direction * STEP) {
      if (isUp(ms) !== up) continue;
      let before = ms - direction * STEP;
      let after = ms;
      for (let i = 0; i < 12; i++) {
        const middle = (before + after) / 2;
        if (isUp(middle) === up) after = middle;
        else before = middle;
      }
      return at(Math.round((before + after) / 2));
    }
    return null;
  };
  const up = isUp(t);
  const rise = up ? change(t, -1, false) : change(t, 1, true);
  if (!up && !rise) return { points: [], rise: null, set: null };
  const start = rise?.t ?? t - REACH / 2;
  const set = change(up ? t : start + STEP, 1, false);
  const end = set?.t ?? start + REACH;
  const points: MoonPoint[] = rise ? [rise] : [];
  for (let ms = Math.ceil((start + 1) / STEP) * STEP; ms < end; ms += STEP) points.push(at(ms));
  if (set) points.push(set);
  return { points, rise, set };
}
