// The energy panel: the power now, the use of today and of the month, its cost, and the forecast of the bill. Each
// value is a sensor of the card option `energy_panel`. This is our own panel, not the paid "Energy Pro" of the original.

import { readPower, solarDayFromStats, type StatRow } from "./energy.ts";
import { formatNumber, formatPower } from "./i18n.ts";
import { dayStart } from "./timetravel/tz.ts";
import type { HassEntity, HomeAssistant } from "./types.ts";

const SENSORS = ["power", "today", "month", "cost_today", "cost_month", "forecast", "compare"] as const;

/** The card option `energy_panel`. Each sensor is an entity id. */
export interface EnergyPanelOptions {
  /** The power now. */
  power: string;
  /** The energy of today and of this month. */
  today?: string;
  month?: string;
  /** Their cost. Without these, the cost is the energy times `price`. */
  cost_today?: string;
  cost_month?: string;
  /** The forecast of the bill, and the difference from the last month. */
  forecast?: string;
  compare?: string;
  /** The power of each phase. */
  phases?: string[];
  /** The page of Home Assistant that a tap opens. */
  navigate?: string;
  /** An ISO 4217 code such as "EUR". Default: the currency of Home Assistant. */
  currency?: string;
  /** The price of 1 kWh: a number, or the sensor that has it. */
  price?: number | string;
}

export interface PanelRow {
  key: "today" | "month" | "forecast" | "compare";
  value: string;
  cost: string | null;
}

export interface PanelModel {
  power: string | null;
  peak: string | null;
  rows: PanelRow[];
  phases: { entity: string; name: string; value: string; share: number }[];
}

const isSensor = (v: unknown): v is string => typeof v === "string" && /^(sensor|input_number|number)\.[a-z0-9_]+$/.test(v);

function isCurrency(code: unknown): code is string {
  return typeof code === "string" && /^[A-Z]{3}$/.test(code);
}

/** The option as it is in the card. A wrong one gives an error that names it. */
export function energyPanelOptions(raw: EnergyPanelOptions | null | undefined): EnergyPanelOptions | null {
  if (raw === undefined || raw === null) return null;
  const check = (ok: boolean, message: string) => {
    if (!ok) throw new Error(`energy_panel.${message}`);
  };
  for (const key of SENSORS) check((key !== "power" && raw[key] === undefined) || isSensor(raw[key]), `${key} must be a sensor`);
  check(raw.phases === undefined || (Array.isArray(raw.phases) && raw.phases.every(isSensor)), "phases must be a list of sensors");
  check(raw.navigate === undefined || (typeof raw.navigate === "string" && /^\/(?!\/)/.test(raw.navigate)), 'navigate must be a page of Home Assistant, such as "/energy"');
  check(raw.currency === undefined || isCurrency(raw.currency), 'currency must be a code of three letters, such as "EUR"');
  check(raw.price === undefined || isSensor(raw.price) || (typeof raw.price === "number" && raw.price >= 0), "price must be the price of 1 kWh, or a sensor");
  const known: readonly string[] = [...SENSORS, "phases", "navigate", "currency", "price"];
  for (const key of Object.keys(raw)) check(known.includes(key), `${key} is not an option`);
  return raw;
}

/** The sensors of the panel, for the history of time travel. */
export function energyPanelEntities(options: EnergyPanelOptions | null): string[] {
  if (!options) return [];
  return [...SENSORS.map((key) => options[key]), options.price, ...(options.phases ?? [])].filter(isSensor);
}

function readNumber(st: HassEntity | undefined): number | null {
  const text = st?.state.trim();
  const value = text ? Number(text) : NaN;
  return Number.isFinite(value) ? value : null;
}

/** A sensor without a unit counts as kWh. */
const TO_KWH: Record<string, number> = { "": 1, Wh: 0.001, kWh: 1, MWh: 1000, GWh: 1e6, MJ: 1 / 3.6, GJ: 1000 / 3.6 };
const CENTS = /^(ct|cts|c|¢|cents?|p|øre|öre|ore)$/i;

/** The price of 1 kWh from a sensor: its unit can have cents, or another unit of energy ("ct/kWh", "EUR/MWh"). */
function readPrice(st: HassEntity | undefined): number | null {
  const value = readNumber(st);
  const [money, energy = "kWh"] = String(st?.attributes.unit_of_measurement ?? "").split("/").map((part) => part.trim());
  const kwh = TO_KWH[energy];
  return value === null || !kwh ? null : (value * (CENTS.test(money) ? 0.01 : 1)) / kwh;
}

/** The midnight of Home Assistant: its sensors of "today" start there, also when the browser is in another zone. */
export const midnight = (hass: HomeAssistant, now: number): number => dayStart(now, hass.config?.time_zone ?? null);

/** The mean power (W) of each five minutes since midnight. `inWatts`: the recorder converted the values already. */
export function dayCurve(hass: HomeAssistant, power: string, rows: readonly StatRow[], now: number, inWatts: boolean): number[] | null {
  if (!rows.length) return null;
  const st = hass.states[power];
  const factor = inWatts || !st ? 1 : (readPower({ ...st, state: "1" }) ?? 1);
  return solarDayFromStats({ [power]: rows.map((r) => ({ ...r, mean: typeof r.mean === "number" ? r.mean * factor : r.mean })) }, new Date(now), midnight(hass, now)).curve;
}

/** What the panel shows. `curve` has the mean power (W) for each five minutes of the day, or null without a history. */
export function panelModel(hass: HomeAssistant, options: EnergyPanelOptions, curve: readonly number[] | null): PanelModel {
  const state = (id: string | undefined) => (id ? hass.states[id] : undefined);
  const unitOf = (st: HassEntity | undefined) => String(st?.attributes.unit_of_measurement ?? "");
  const currency = options.currency ?? hass.config?.currency;
  const money = (value: number, st?: HassEntity, sign = false) => {
    const code = isCurrency(unitOf(st)) ? unitOf(st) : currency;
    return isCurrency(code) ? value.toLocaleString(hass.language, { style: "currency", currency: code, signDisplay: sign ? "exceptZero" : "auto" }) : null;
  };
  const price = typeof options.price === "number" ? options.price : readPrice(state(options.price));

  const rows: PanelRow[] = [];
  const use = (key: "today" | "month", costId: string | undefined) => {
    const st = state(options[key]);
    const value = readNumber(st);
    const factor = TO_KWH[unitOf(st)];
    if (value === null || !factor) return;
    const kwh = value * factor;
    const cost = costId ? readNumber(state(costId)) : price === null ? null : kwh * price;
    rows.push({ key, value: `${formatNumber(hass, kwh, kwh < 100 ? 1 : 0)} kWh`, cost: cost === null ? null : money(cost, state(costId)) });
  };
  use("today", options.cost_today);
  use("month", options.cost_month);
  for (const key of ["forecast", "compare"] as const) {
    const st = state(options[key]);
    const value = readNumber(st);
    if (value === null) continue;
    const unit = unitOf(st);
    const sign = key === "compare";
    // a sensor of money has the code of its currency as its unit, or the class for it
    const asMoney = st?.attributes.device_class === "monetary" || isCurrency(unit) ? money(value, st, sign) : null;
    const plain = `${sign && value > 0 ? "+" : ""}${formatNumber(hass, value, 1)}${unit ? ` ${unit}` : ""}`;
    rows.push({ key, value: asMoney ?? plain, cost: null });
  }

  const phases = (options.phases ?? []).flatMap((entity) => {
    const st = state(entity);
    const watts = readPower(st);
    return watts === null ? [] : [{ entity, name: String(st?.attributes.friendly_name ?? entity), watts }];
  });
  const largest = Math.max(1, ...phases.map((p) => p.watts));
  const power = readPower(state(options.power));
  const peak = curve?.length ? Math.max(...curve) : 0;
  return {
    power: power === null ? null : formatPower(hass, power),
    peak: peak > 0 ? formatPower(hass, peak) : null,
    rows,
    phases: phases.map(({ entity, name, watts }) => ({ entity, name, value: formatPower(hass, watts), share: Math.max(0, watts) / largest })),
  };
}
