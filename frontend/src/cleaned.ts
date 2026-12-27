// The rooms that a robot vacuum cleaned: the floor of a room takes a colour from the age of its last cleaning. The
// times come from the attribute `cleaned` of a sensor (docs/robot.md), so any robot can fill it.

import type { Building } from "./model.ts";
import type { HassEntity } from "./types.ts";

type Rgb = [number, number, number];
const NAMES = ["now", "fresh", "middle", "old"] as const;
type ColorName = (typeof NAMES)[number];

/** The card option `cleaning`. */
export interface CleaningOptions {
  /** The room where the robot is. Its attribute `cleaned` has the seconds since 1970 of the last cleaning of each room. */
  sensor: string;
  /** The robot: without it, the room of the current cleaning has no colour of its own. */
  vacuum?: string;
  /** The name of a room of the map -> the names that the robot uses for it. A room that is not here has the same name. */
  rooms?: Record<string, string[]>;
  /** After this time a room has no colour (24). */
  hours?: number;
  /** "#rrggbb" for: the current cleaning, a new one, half of the time, and all of the time. */
  colors?: Partial<Record<ColorName, string>>;
}

/** Not blue: the lines, the furniture, and the sky of the neon look are blue. */
export const DEFAULT_COLORS: Record<ColorName, Rgb> = { now: [0.95, 0.1, 1], fresh: [0.3, 0.9, 0.5], middle: [1, 0.85, 0.3], old: [1, 0.25, 0.25] };
const DEFAULT_HOURS = 24;

/** The clocks of the browser and of Home Assistant can differ by this (seconds). */
const CLOCKS = 120;

/** A name without case, accents, spaces, and signs, in each alphabet. ("ue" is "ü", as in the rest of the map.) */
function nameKey(name: string): string {
  const key = name
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([aou])e/g, "$1")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return key || name;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The option as it is in the card. A wrong one gives an error that names it. */
export function cleaningOptions(raw: CleaningOptions | null | undefined): CleaningOptions | null {
  if (raw === undefined || raw === null) return null;
  const check = (ok: boolean, message: string) => {
    if (!ok) throw new Error(`cleaning.${message}`);
  };
  check(typeof raw.sensor === "string" && raw.sensor.startsWith("sensor."), "sensor must be the sensor with the room of the robot");
  check(raw.vacuum === undefined || (typeof raw.vacuum === "string" && raw.vacuum.startsWith("vacuum.")), "vacuum must be a vacuum entity");
  check(raw.hours === undefined || (typeof raw.hours === "number" && raw.hours > 0), "hours must be a number above 0");
  check(raw.rooms === undefined || (isRecord(raw.rooms) && Object.values(raw.rooms).every((r) => Array.isArray(r) && r.every((n) => typeof n === "string"))), "rooms must have a list of names for each room");
  check(raw.colors === undefined || isRecord(raw.colors), 'colors must have colors as "#rrggbb"');
  for (const [name, color] of Object.entries(raw.colors ?? {})) {
    check((NAMES as readonly string[]).includes(name) && /^#[0-9a-f]{6}$/i.test(String(color)), `colors.${name} must be one of ${NAMES.join(", ")}, as "#rrggbb"`);
  }
  for (const key of Object.keys(raw)) check(["sensor", "vacuum", "rooms", "hours", "colors"].includes(key), `${key} is not an option`);
  return raw;
}

/** The entities that the colours need, also in time travel. */
export const cleaningEntities = (options: CleaningOptions | null): string[] => (options ? [options.sensor, options.vacuum].filter((id): id is string => !!id) : []);

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;

export function cleaningColors(options: CleaningOptions): Record<ColorName, Rgb> {
  const own = Object.entries(options.colors ?? {}).map(([name, color]) => [name, rgb(color)]);
  return { ...DEFAULT_COLORS, ...Object.fromEntries(own) };
}

export const cleaningHours = (options: CleaningOptions): number => options.hours ?? DEFAULT_HOURS;

const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((c, i) => c + (b[i] - c) * t) as Rgb;

/** Room id -> colour at the moment `now` (ms). A room without a cleaning in the time of the option is not in the map. */
export function cleanedColors(states: Record<string, HassEntity>, building: Building, options: CleaningOptions, now: number): Map<string, Rgb> {
  const out = new Map<string, Rgb>();
  const sensor = states[options.sensor];
  if (!sensor) return out;
  const { now: current, fresh, middle, old } = cleaningColors(options);
  const times = new Map<string, number>();
  if (isRecord(sensor.attributes.cleaned)) for (const [name, time] of Object.entries(sensor.attributes.cleaned)) if (typeof time === "number") times.set(nameKey(name), Math.max(time, times.get(nameKey(name)) ?? 0));
  // a room that is not in the task of the robot is only on its way
  const task = Array.isArray(sensor.attributes.task_rooms) ? sensor.attributes.task_rooms : [];
  const cleans = !!options.vacuum && states[options.vacuum]?.state === "cleaning" && (!task.length || task.includes(sensor.state));
  const here = cleans ? nameKey(sensor.state) : null;
  const names = new Map(Object.entries(options.rooms ?? {}).map(([room, list]) => [nameKey(room), list.map(nameKey)]));
  for (const room of building.floors.flatMap((floor) => floor.rooms)) {
    const keys = names.get(nameKey(room.name)) ?? [nameKey(room.name)];
    if (here !== null && keys.includes(here)) {
      out.set(room.id, current);
      continue;
    }
    // in time travel, a cleaning after that moment did not happen yet
    const ages = keys
      .map((key) => now / 1000 - (times.get(key) ?? -Infinity))
      .filter((seconds) => seconds >= -CLOCKS)
      .map((seconds) => Math.max(0, seconds) / (cleaningHours(options) * 3600))
      .filter((age) => age <= 1);
    if (!ages.length) continue;
    const age = Math.min(...ages);
    out.set(room.id, age <= 0.5 ? mix(fresh, middle, age * 2) : mix(middle, old, age * 2 - 1));
  }
  return out;
}
