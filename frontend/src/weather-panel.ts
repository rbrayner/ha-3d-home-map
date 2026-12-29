// The weather panel: the condition and the temperature outside, the temperature inside, and the next hours. The outside
// comes from the weather entity of Home Assistant, and the inside from a sensor that the person selects.

import { formatNumber, translate, type I18nKey } from "./i18n.ts";
import type { HassEntity, HomeAssistant } from "./types.ts";
import { hourCycle } from "./units.ts";
import { measuredCondition, WEATHER_CONDITIONS } from "./weather.ts";

/** The card option `weather_panel`: `true`, or the sensors to use. */
export interface WeatherPanelOptions {
  /** The temperature inside. */
  inside?: string;
  /** Its name in the panel. Default: the name of the sensor. */
  inside_name?: string;
  /** Your own sensor of the temperature outside. Default: the temperature of the weather entity. */
  outside?: string;
}
export type WeatherPanelConfig = WeatherPanelOptions | boolean;

const ICONS: Record<string, string> = {
  sunny: "☀️",
  "clear-night": "🌙",
  partlycloudy: "⛅",
  cloudy: "☁️",
  fog: "🌫️",
  rainy: "🌧️",
  pouring: "🌧️",
  hail: "🧊",
  "snowy-rainy": "🌨️",
  snowy: "❄️",
  lightning: "🌩️",
  "lightning-rainy": "⛈️",
  windy: "💨",
  "windy-variant": "💨",
  exceptional: "⚠️",
};

export const weatherIcon = (condition: string): string | null => ICONS[condition] ?? null;

export interface WeatherPanelModel {
  condition: string | null;
  icon: string | null;
  outside: string | null;
  inside: { name: string; value: string } | null;
  details: string[];
  /** Who gives the weather: a service such as Met.no asks for its name. */
  source: string | null;
}

export interface ForecastHour {
  time: string;
  icon: string | null;
  condition: string | null;
  temperature: string;
}

/** An hour as `weather/subscribe_forecast` gives it. */
export interface RawForecast {
  datetime: string;
  condition?: string | null;
  temperature?: number | null;
}

const isSensor = (v: unknown): v is string => typeof v === "string" && /^(sensor|input_number|number)\.[a-z0-9_]+$/.test(v);

/** The option as it is in the card. A wrong one gives an error that names it. */
export function weatherPanelOptions(raw: WeatherPanelConfig | null | undefined): WeatherPanelOptions | null {
  if (raw === undefined || raw === null || raw === false) return null;
  if (raw === true) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("weather_panel must be true, or a list of options");
  const { inside, outside, inside_name, ...other } = raw;
  if (inside !== undefined && !isSensor(inside)) throw new Error("weather_panel.inside must be a sensor");
  if (outside !== undefined && !isSensor(outside)) throw new Error("weather_panel.outside must be a sensor");
  if (inside_name !== undefined && typeof inside_name !== "string") throw new Error("weather_panel.inside_name must be a text");
  const [unknown] = Object.keys(other);
  if (unknown) throw new Error(`weather_panel.${unknown} is not an option`);
  return raw;
}

/** The sensors of the panel, for the history of time travel. */
export function weatherPanelEntities(raw: WeatherPanelConfig | null): string[] {
  return raw && raw !== true ? [raw.inside, raw.outside].filter(isSensor) : [];
}

/** Whole degrees. The unit is the one of the home, so the panel does not repeat it. */
function degrees(hass: HomeAssistant, value: unknown): string | null {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? `${formatNumber(hass, Math.round(n) || 0, 0)}°` : null;
}

function conditionName(hass: HomeAssistant, condition: string | null | undefined): string | null {
  return condition && WEATHER_CONDITIONS.includes(condition) ? translate(hass, `wx_${condition.replace("-", "_")}` as I18nKey) : null;
}

export function weatherPanelModel(hass: HomeAssistant, options: WeatherPanelOptions, weatherId: string | null, rainId?: string | null): WeatherPanelModel | null {
  const state = (id: string | null | undefined): HassEntity | undefined => (id ? hass.states[id] : undefined);
  const weather = state(weatherId);
  const attrs = weather?.attributes ?? {};
  const now = weather ? measuredCondition(hass, weather.state, rainId) : null;
  const condition = conditionName(hass, now);
  const room = state(options.inside);
  const value = degrees(hass, room?.state);
  const inside = value === null ? null : { name: options.inside_name ?? String(room?.attributes.friendly_name ?? options.inside), value };
  const outside = degrees(hass, options.outside ? state(options.outside)?.state : attrs.temperature);
  if (condition === null && outside === null && inside === null) return null;
  const details: string[] = [];
  if (typeof attrs.humidity === "number") details.push(`${translate(hass, "wx_humidity")} ${formatNumber(hass, attrs.humidity, 0)}%`);
  if (typeof attrs.wind_speed === "number") details.push(`${translate(hass, "wx_wind")} ${formatNumber(hass, attrs.wind_speed, 0)} ${String(attrs.wind_speed_unit ?? "")}`.trim());
  return {
    condition,
    icon: condition && now ? weatherIcon(now) : null,
    outside,
    inside,
    details,
    source: typeof attrs.attribution === "string" ? attrs.attribution : null,
  };
}

/** The next hours of the forecast, in the time zone of the home. */
export function forecastHours(hass: HomeAssistant, forecast: readonly RawForecast[] | null, now: number, count = 5): ForecastHour[] {
  return (forecast ?? [])
    .flatMap((f): ForecastHour[] => {
      const t = Date.parse(f.datetime);
      const temperature = degrees(hass, f.temperature);
      if (!(t > now) || temperature === null) return [];
      const time = new Date(t).toLocaleTimeString(hass.language, { hour: "numeric", ...hourCycle(hass), timeZone: hass.config?.time_zone });
      return [{ time, icon: weatherIcon(f.condition ?? ""), condition: conditionName(hass, f.condition), temperature }];
    })
    .slice(0, count);
}
