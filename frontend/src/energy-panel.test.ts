import assert from "node:assert/strict";
import { test } from "node:test";
import { dayCurve, energyPanelEntities, energyPanelOptions, panelModel, type EnergyPanelOptions } from "./energy-panel.ts";
import type { HassEntity, HomeAssistant } from "./types.ts";

function home(values: Record<string, [string, string?]>, extra: Record<string, unknown> = {}): HomeAssistant {
  const states = Object.fromEntries(
    Object.entries(values).map(([id, [state, unit]]) => [id, { entity_id: id, state, attributes: { unit_of_measurement: unit, friendly_name: id } } as unknown as HassEntity]),
  );
  return { language: "en", states, config: { currency: "USD" }, ...extra } as unknown as HomeAssistant;
}
const HOME = home({
  "sensor.power": ["2.5", "kW"],
  "sensor.today": ["12.34", "kWh"],
  "sensor.month": ["250000", "Wh"],
  "sensor.cost": ["3.5", "EUR"],
  "sensor.price": ["0.25", "EUR/kWh"],
  "sensor.bill": ["80", "EUR"],
  "sensor.more": ["-12.5", "%"],
  "sensor.a": ["1500", "W"],
  "sensor.b": ["500", "W"],
  "sensor.gone": ["unavailable"],
});
const model = (options: Partial<EnergyPanelOptions>, hass = HOME, curve: number[] | null = null) => panelModel(hass, energyPanelOptions({ power: "sensor.power", ...options })!, curve);
const row = (options: Partial<EnergyPanelOptions>, key: string) => model(options).rows.find((r) => r.key === key);

test("only the power is required", () => {
  assert.deepEqual(model({}), { power: "2.5 kW", peak: null, rows: [], phases: [] });
});

test("the energy is in kWh, whatever the unit of the sensor", () => {
  assert.equal(row({ today: "sensor.today" }, "today")!.value, "12.3 kWh");
  assert.equal(row({ month: "sensor.month" }, "month")!.value, "250 kWh");
});

test("the cost comes from its sensor, else from the price of 1 kWh, else there is none", () => {
  const base = { today: "sensor.today", currency: "EUR" };
  assert.equal(row({ ...base, cost_today: "sensor.cost", price: 100 }, "today")!.cost, "€3.50");
  assert.equal(row({ ...base, price: 0.5 }, "today")!.cost, "€6.17");
  assert.equal(row({ ...base, price: "sensor.price" }, "today")!.cost, "€3.09");
  assert.equal(row(base, "today")!.cost, null);
});

test("the currency is the one of the option, else the one of Home Assistant, in the form of the language", () => {
  assert.equal(row({ today: "sensor.today", price: 1 }, "today")!.cost, "$12.34");
  const pt = home({ "sensor.power": ["1", "W"], "sensor.today": ["10", "kWh"] }, { language: "pt-BR" });
  assert.equal(panelModel(pt, energyPanelOptions({ power: "sensor.power", today: "sensor.today", price: 1.5, currency: "BRL" })!, null).rows[0].cost!.replace(/\s/g, " "), "R$ 15,00");
  const none = home({ "sensor.power": ["1", "W"], "sensor.today": ["10", "kWh"] }, { config: {} });
  assert.equal(panelModel(none, energyPanelOptions({ power: "sensor.power", today: "sensor.today", price: 1.5 })!, null).rows[0].cost, null, "no currency: no cost");
});

test("the forecast is money, and the difference has a sign and its own unit", () => {
  assert.equal(row({ forecast: "sensor.bill", currency: "EUR" }, "forecast")!.value, "€80.00");
  assert.equal(row({ compare: "sensor.more" }, "compare")!.value, "-12.5 %");
  assert.equal(row({ compare: "sensor.bill", currency: "EUR" }, "compare")!.value, "+€80.00");
  assert.equal(row({ forecast: "sensor.today" }, "forecast")!.value, "12.3 kWh");
});

test("a missing or unavailable value is not in the panel", () => {
  const all = model({ today: "sensor.gone", month: "sensor.nothing", forecast: "sensor.gone", compare: "sensor.gone", phases: ["sensor.a", "sensor.gone"] });
  assert.deepEqual(all.rows, []);
  assert.deepEqual(all.phases.map((p) => p.entity), ["sensor.a"]);
  assert.equal(model({ power: "sensor.gone" }).power, null);
  assert.equal(row({ today: "sensor.today", cost_today: "sensor.gone", price: 1 }, "today")!.cost, null, "never another source than the one of the option");
});

test("a home with one phase has no bars, and one with two phases has two", () => {
  assert.deepEqual(model({}).phases, []);
  assert.deepEqual(model({ phases: [] }).phases, []);
  assert.equal(model({ phases: ["sensor.a", "sensor.b"] }).phases.length, 2);
});

test("a bar for each phase, with its share of the largest one", () => {
  assert.deepEqual(model({ phases: ["sensor.a", "sensor.b"] }).phases.map(({ value, share }) => [value, share]), [["1.5 kW", 1], ["500 W", 500 / 1500]]);
});

test("the peak is the largest mean of the day", () => {
  assert.equal(model({}, HOME, [100, 4200, 300]).peak, "4.2 kW");
});

test("a wrong option gives a clear error", () => {
  assert.equal(energyPanelOptions(undefined), null);
  for (const [options, name] of [
    [{}, "power"],
    [{ power: "sensor.power", today: 5 }, "today"],
    [{ power: "sensor.power", currency: "dollars" }, "currency"],
    [{ power: "sensor.power", price: -1 }, "price"],
    [{ power: "sensor.power", price: "cheap" }, "price"],
    [{ power: "sensor.power", phases: "sensor.a" }, "phases"],
    [{ power: "sensor.power", navigate: "https://example.com" }, "navigate"],
    [{ power: "sensor.power", toady: "sensor.today" }, "toady"],
    [{ power: "switch.main" }, "power"],
  ] as const) assert.throws(() => energyPanelOptions(options as never), new RegExp(`energy_panel\\.${name}`));
});

test("time travel gets each sensor of the panel", () => {
  const options = energyPanelOptions({ power: "sensor.power", today: "sensor.today", price: "sensor.price", phases: ["sensor.a"], navigate: "/energy", currency: "EUR" });
  assert.deepEqual(energyPanelEntities(options), ["sensor.power", "sensor.today", "sensor.price", "sensor.a"]);
  assert.deepEqual(energyPanelEntities(null), []);
});

test("the price sensor can be in cents, or for another unit of energy", () => {
  const cost = (state: string, unit?: string) => {
    const hass = home({ "sensor.power": ["1", "W"], "sensor.today": ["10", "kWh"], "sensor.price": [state, unit] });
    return panelModel(hass, energyPanelOptions({ power: "sensor.power", today: "sensor.today", price: "sensor.price", currency: "EUR" })!, null).rows[0].cost;
  };
  for (const [state, unit] of [["0.32", "EUR/kWh"], ["32", "ct/kWh"], ["320", "EUR/MWh"], ["0.00032", "€/Wh"], ["0.32", "EUR"], ["0.32", ""]] as const) assert.equal(cost(state, unit), "€3.20", unit);
  assert.equal(cost("5", "EUR/m³"), null, "a price for another thing is not a price of energy");
});

test("an energy sensor in another unit is converted, and an unknown unit is not in the panel", () => {
  const value = (state: string, unit: string) => panelModel(home({ "sensor.power": ["1", "W"], "sensor.today": [state, unit] }), energyPanelOptions({ power: "sensor.power", today: "sensor.today" })!, null).rows[0]?.value;
  assert.equal(value("36", "MJ"), "10 kWh");
  assert.equal(value("5", "m³"), undefined);
});

test("a sensor that names its currency has priority over the option", () => {
  assert.equal(row({ forecast: "sensor.bill", currency: "USD" }, "forecast")!.value, "€80.00");
});

test("the day starts at the midnight of Home Assistant, and the curve is in watts", () => {
  // 01:00 in Tokyo is 16:00 UTC of the day before
  const hass = home({ "sensor.power": ["3.4", "kW"] }, { config: { time_zone: "Asia/Tokyo" } });
  const now = Date.UTC(2026, 5, 1, 16);
  const midnight = Date.UTC(2026, 5, 1, 15);
  const rows = [{ start: midnight - 300000, mean: 9 }, { start: midnight, mean: 3.4 }, { start: midnight + 300000, mean: 1 }];
  const curve = dayCurve(hass, "sensor.power", rows, now, false)!;
  assert.deepEqual(curve.slice(0, 2), [3400, 1000]);
  assert.equal(curve.length, 10);
  assert.equal(dayCurve(hass, "sensor.power", [{ start: midnight, mean: 3400 }], now, true)![0], 3400, "the recorder answers in watts");
  assert.equal(dayCurve(hass, "sensor.power", [], now, true), null);
});
