import assert from "node:assert/strict";
import { test } from "node:test";
import type { HassEntity, HomeAssistant } from "./types.ts";
import { forecastHours, weatherIcon, weatherPanelEntities, weatherPanelModel, weatherPanelOptions, type WeatherPanelOptions } from "./weather-panel.ts";
import { WEATHER_CONDITIONS } from "./weather.ts";

const state = (value: string, attributes: Record<string, unknown> = {}) => ({ entity_id: "", state: value, attributes }) as HassEntity;
const hass = {
  language: "en",
  states: {
    "weather.home": state("rainy", { temperature: 25.4, temperature_unit: "°C", humidity: 82, wind_speed: 20.2, wind_speed_unit: "km/h", attribution: "Data from an institute" }),
    "sensor.lounge": state("23.4", { friendly_name: "Lounge temperature", unit_of_measurement: "°C" }),
    "sensor.garden": state("77", { friendly_name: "Garden", unit_of_measurement: "°F" }),
    "sensor.gone": state("unavailable", { friendly_name: "Gone" }),
  },
} as unknown as HomeAssistant;
const model = (options: WeatherPanelOptions = {}, id: string | null = "weather.home", h = hass) => weatherPanelModel(h, options, id);

test("the panel has the condition and the temperature of the weather entity", () => {
  assert.deepEqual(model(), { condition: "Rainy", icon: "🌧️", outside: "25°", inside: null, details: ["Humidity 82%", "Wind 20 km/h"], source: "Data from an institute" });
});

test("with a rain sensor, the panel says the same as the map", () => {
  const panel = (rain: string) => {
    const h = { ...hass, states: { ...hass.states, "sensor.rain": state(rain, { unit_of_measurement: "mm/h" }) } } as HomeAssistant;
    const m = weatherPanelModel(h, {}, "weather.home", "sensor.rain");
    return [m?.condition, m?.icon, m?.outside];
  };
  assert.deepEqual(panel("0"), ["Cloudy", "☁️", "25°"]);
  assert.deepEqual(panel("3"), ["Rainy", "🌧️", "25°"]);
  assert.deepEqual(panel("unavailable"), ["Rainy", "🌧️", "25°"]);
});

test("each person selects the sensor of the inside, and its name", () => {
  assert.deepEqual(model({ inside: "sensor.lounge" })?.inside, { name: "Lounge temperature", value: "23°" });
  assert.deepEqual(model({ inside: "sensor.lounge", inside_name: "Lounge" })?.inside, { name: "Lounge", value: "23°" });
  assert.equal(model({ inside: "sensor.gone" })?.inside, null);
});

test("a sensor of the garden has priority over the forecast, in its own unit", () => {
  assert.equal(model({ outside: "sensor.garden" })?.outside, "77°");
  assert.equal(model({ outside: "sensor.gone" })?.outside, null);
});

test("without the weather, the temperatures stay; without both, there is no panel", () => {
  assert.deepEqual(model({ inside: "sensor.lounge" }, null), { condition: null, icon: null, outside: null, inside: { name: "Lounge temperature", value: "23°" }, details: [], source: null });
  assert.equal(model({}, null), null);
});

test("each condition of Home Assistant has an icon and a name", () => {
  assert.equal(WEATHER_CONDITIONS.length, 15);
  for (const condition of WEATHER_CONDITIONS) {
    assert.ok(weatherIcon(condition), condition);
    const h = { ...hass, states: { "weather.home": state(condition) } } as HomeAssistant;
    const text = model({}, "weather.home", h)?.condition;
    assert.ok(text && !text.startsWith("wx_"), `${condition}: ${text}`);
  }
  assert.deepEqual(["snowy", "snowy-rainy", "hail", "fog", "windy", "lightning"].map(weatherIcon), ["❄️", "🌨️", "🧊", "🌫️", "💨", "🌩️"]);
});

test("the forecast has the next hours in the time zone of the home", () => {
  const now = Date.UTC(2026, 0, 2, 12, 30);
  const hour = (h: number, condition = "snowy") => ({ datetime: new Date(Date.UTC(2026, 0, 2, h)).toISOString(), condition, temperature: -h / 10 });
  const h = { ...hass, config: { time_zone: "Europe/Berlin" }, locale: { time_format: "24" } } as unknown as HomeAssistant;
  const hours = forecastHours(h, [hour(11), hour(12), hour(13, "fog"), hour(14), hour(15), hour(16), hour(17), hour(18)], now);
  assert.equal(hours.length, 5);
  assert.deepEqual(hours[0], { time: "14", icon: "🌫️", condition: "Fog", temperature: "-1°" });
  assert.deepEqual(forecastHours(h, null, now), []);
  assert.deepEqual(forecastHours(h, [{ datetime: "text", condition: "x", temperature: null }] as never, now), []);
});

test("a wrong option gives an error that names it", () => {
  assert.equal(weatherPanelOptions(undefined), null);
  assert.equal(weatherPanelOptions(false), null);
  assert.deepEqual(weatherPanelOptions(true), {});
  assert.throws(() => weatherPanelOptions({ inside: "light.x" }), /weather_panel\.inside/);
  assert.throws(() => weatherPanelOptions({ outside: 3 } as never), /weather_panel\.outside/);
  assert.throws(() => weatherPanelOptions({ inside_name: 3 } as never), /weather_panel\.inside_name/);
  assert.throws(() => weatherPanelOptions({ room: "x" } as never), /weather_panel\.room/);
  assert.throws(() => weatherPanelOptions("yes" as never), /weather_panel/);
});

test("time travel loads the sensors of the panel", () => {
  assert.deepEqual(weatherPanelEntities({ inside: "sensor.a", outside: "sensor.b" }), ["sensor.a", "sensor.b"]);
  assert.deepEqual(weatherPanelEntities(true), []);
  assert.deepEqual(weatherPanelEntities(null), []);
});
