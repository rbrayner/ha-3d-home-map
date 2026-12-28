// The lightning of a storm: a weak light in the clouds, and sometimes a thin bolt far behind the house. The sky draws it
// (sky.ts); the numbers are here, so that a test can read them.

type Point = [number, number];

/** A line from its first point. The trunk goes from [0, 0] to y = 1; x is in parts of its height. */
export interface BoltPath {
  points: Point[];
  width: number;
  alpha: number;
}

export interface Strike {
  /** When it starts (ms, the clock of the caller). */
  at: number;
  /** Where it is, across the picture (0 … 1). */
  x: number;
  bolt: BoltPath[] | null;
}

/** How long one lightning is on the screen. */
export const FLASH_MS = 650;
const SOONEST_MS = 3000;
const LATEST_MS = 12_000;
const BOLTS = 0.35;

/** The brightness (0 … 1) this long after the start: two short peaks, never a fast flicker. */
export function flashLevel(age: number): number {
  if (age < 0 || age >= FLASH_MS) return 0;
  const peak = (at: number, height: number) => (age < at ? 0 : height * Math.exp(-(age - at) / 95));
  return Math.min(1, peak(0, 0.75) + peak(210, 0.9)) * Math.min(1, (FLASH_MS - age) / 120);
}

/** Points between two others, each a little off the straight line. The last one is `to`. */
function crooked(from: Point, to: Point, off: number, rnd: () => number): Point[] {
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.05) return [to];
  const middle: Point = [(from[0] + to[0]) / 2 + (rnd() - 0.5) * off, (from[1] + to[1]) / 2 + (rnd() - 0.5) * off * 0.35];
  return [...crooked(from, middle, off * 0.54, rnd), ...crooked(middle, to, off * 0.54, rnd)];
}

/** The trunk of a bolt, then its branches. */
export function boltPaths(rnd: () => number): BoltPath[] {
  const start: Point = [0, 0];
  const trunk = [start, ...crooked(start, [(rnd() - 0.5) * 0.5, 1], 0.34, rnd)];
  const paths: BoltPath[] = [{ points: trunk, width: 1.7, alpha: 0.95 }];
  const count = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < count; i++) {
    const from = trunk[Math.floor(trunk.length * (0.2 + 0.6 * ((i + rnd()) / count)))];
    const side = rnd() < 0.5 ? -1 : 1;
    const to: Point = [from[0] + side * (0.15 + rnd() * 0.2), from[1] + 0.2 + rnd() * 0.18];
    paths.push({ points: [from, ...crooked(from, to, 0.16, rnd)], width: 0.8, alpha: 0.5 });
  }
  return paths;
}

export function nextStrike(now: number, rnd: () => number = Math.random): Strike {
  return { at: now + SOONEST_MS + rnd() * (LATEST_MS - SOONEST_MS), x: 0.12 + rnd() * 0.76, bolt: rnd() < BOLTS ? boltPaths(rnd) : null };
}
