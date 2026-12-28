// Invented history for the preview's time travel: a week of an ordinary household, relative to now and the
// same on every load (seeded). It answers neonplan3d/timetravel/history in the compact format of the
// integration (see custom_components/neonplan3d/timetravel_rows.py). Nobody's real data.

const DAYS = 7;
const STEP = 300;

/** A small seeded random generator (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Local midnight `back` days ago (ms). */
function midnight(back) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - back);
  return d.getTime();
}

/** Hours of the local day as a fraction (7.5 = 07:30). */
function hourOf(t) {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

const at = (day, h, jitterMin = 0, r = Math.random) => day + h * 3600000 + Math.round((r() * 2 - 1) * jitterMin) * 60000;

/** Every state change of the simulated entities over the last week: id -> [{t, s, a}] in time order. */
function buildEvents() {
  const ev = {};
  const add = (id, t, s, a = null) => (ev[id] ??= []).push({ t, s, a });
  const span = (id, from, to, on = "on", off = "off", aOn = null) => {
    add(id, from, on, aOn);
    add(id, to, off);
  };
  const light = (id, from, to, attrs) => span(id, from, to, "on", "off", attrs);
  // everything starts in a quiet night state a week ago
  const start = midnight(DAYS) - 3600000;
  for (const id of ["light.living_room_ceiling", "light.floor_lamp", "light.kitchen", "light.bedroom", "light.bedside", "light.bath", "light.hallway", "light.kids_room", "light.desk", "light.dining_table", "light.kitchen_left_side", "light.kitchen_right_side", "light.garden", "light.pool", "light.front_door", "light.led_strip"]) add(id, start, "off");
  for (const id of ["binary_sensor.front_door", "binary_sensor.kitchen_window", "binary_sensor.bedroom_window", "binary_sensor.bedroom_tilted", "binary_sensor.living_room_patio", "binary_sensor.living_room_patio_2", "binary_sensor.bath_window", "binary_sensor.bath_leak", "binary_sensor.kitchen_smoke", "binary_sensor.hallway_motion", "binary_sensor.kitchen_presence", "binary_sensor.fridge_door", "binary_sensor.freezer_door", "binary_sensor.living_room_camera_motion", "binary_sensor.living_room_camera_person", "switch.coffee_machine"]) add(id, start, "off");
  add("binary_sensor.bed_left_side", start, "on");
  add("binary_sensor.bed_right_side", start, "on");
  add("binary_sensor.garage_car", start, "on");
  add("cover.living_room", start, "closed", { current_position: 0 });
  add("cover.kitchen", start, "closed", { current_position: 0 });
  add("cover.garage_door", start, "closed", { current_position: 0 });
  add("vacuum.robbie", start, "docked");
  add("switch.christmas_tree", start, "off");
  add("switch.fairy_lights", start, "off");
  add("device_tracker.second_car", start, "home");
  add("lock.van", start, "locked");
  add("alarm_control_panel.house", start, "disarmed");
  add("weather.home", start, "clear-night", { temperature: 14, humidity: 60, cloud_coverage: 10, wind_speed: 6, wind_speed_unit: "km/h" });
  add("media_player.tv", start, "off");
  add("media_player.kitchen_speaker", start, "idle", { volume_level: 0.45 });
  add("media_player.bath_speaker", start, "idle", { volume_level: 0.3 });
  add("climate.living_room", start, "heat", { hvac_action: "idle", current_temperature: 19.6, temperature: 18 });
  add("climate.bedroom", start, "heat", { hvac_action: "idle", current_temperature: 17.8, temperature: 17 });

  const RADIO = ["Morning show", "News", "Breakfast radio", "Weather and traffic"];
  const SHOWS = ["Series", "Crime series", "Documentary", "Football", "Evening quiz"];
  let cleaned = {};
  for (let back = DAYS; back >= 0; back--) {
    const day = midnight(back);
    const r = rng(1000 + back);
    const weekday = new Date(day).getDay();
    // the last two days: someone left in a hurry – the hall light stays on and the kitchen window open until noon
    const hurry = back <= 1;
    // the Christmas tree is lit in the evening
    span("switch.christmas_tree", at(day, 17), at(day, 23));
    span("switch.fairy_lights", at(day, 17), at(day, 23));
    // morning: bedside lamp, bathroom, warm kitchen light from 20 to 60 %, coffee, radio
    light("light.bedside", at(day, 6.3, 3, r), at(day, 6.6, 3, r), { brightness: 51, color_mode: "color_temp", color_temp_kelvin: 2700 });
    span("binary_sensor.bed_left_side", at(day, 6.35, 3, r), at(day, 23.25, 8, r), "off", "on");
    span("binary_sensor.bed_right_side", at(day, 6.5, 5, r), at(day, 23.2, 8, r), "off", "on");
    light("light.bath", at(day, 6.58, 2, r), at(day, 7.08, 2, r), { brightness: 220, color_mode: "color_temp", color_temp_kelvin: 4000 });
    const k0 = at(day, 6.5, 2, r);
    for (let i = 0; i <= 8; i++) add("light.kitchen", k0 + i * 225000, "on", { brightness: Math.round((20 + i * 5) * 2.55), color_mode: "color_temp", color_temp_kelvin: 2700 });
    add("light.kitchen", at(day, 8.17, 4, r), "off");
    light("light.hallway", at(day, 6.67, 2, r), hurry ? at(day, 17.5, 2, r) : at(day, 7.75, 2, r), { brightness: 120, color_mode: "color_temp", color_temp_kelvin: 3000 });
    span("switch.coffee_machine", at(day, 6.85, 2, r), at(day, 7.15, 2, r));
    const radio = RADIO[back % RADIO.length];
    add("media_player.kitchen_speaker", at(day, 7.0, 3, r), "playing", { media_title: radio, app_name: "Radio", volume_level: 0.35 });
    add("media_player.kitchen_speaker", at(day, 7.35, 3, r), "playing", { media_title: "Blue Train", media_artist: "John Coltrane", app_name: "Radio", volume_level: 0.5 });
    const radioOff = at(day, 7.67, 3, r);
    add("media_player.kitchen_speaker", radioOff, "idle", { volume_level: 0.35 });
    add("media_player.bath_speaker", at(day, 6.6, 2, r), "playing", { media_title: radio, app_name: "Radio", volume_level: 0.3 });
    add("media_player.bath_speaker", at(day, 7.08, 2, r), "idle", { volume_level: 0.3 });
    span("binary_sensor.kitchen_presence", at(day, 6.52, 2, r), at(day, 7.7, 2, r));
    for (const h of [6.55, 7.05, 12.4, 18.6, 19.2]) span("binary_sensor.fridge_door", at(day, h, 3, r), at(day, h, 3, r) + 25000);
    // the bedroom window tilted for airing
    const tilt = at(day, 6.75, 3, r);
    const shut = at(day, 7.33, 3, r);
    span("binary_sensor.bedroom_window", tilt, shut);
    span("binary_sensor.bedroom_tilted", tilt, shut);
    span("binary_sensor.kitchen_window", at(day, 7.1, 4, r), hurry ? at(day, 12.1, 4, r) : at(day, 7.3, 4, r));
    // heating in the morning and the evening
    add("climate.living_room", at(day, 5.5, 0, r), "heat", { hvac_action: "heating", current_temperature: 19.5, temperature: 21.5 });
    add("climate.living_room", at(day, 7.0, 0, r), "heat", { hvac_action: "idle", current_temperature: 21.4, temperature: 18 });
    add("climate.living_room", at(day, 17.0, 0, r), "heat", { hvac_action: "heating", current_temperature: 19.9, temperature: 21.5 });
    add("climate.living_room", at(day, 21.0, 0, r), "heat", { hvac_action: "idle", current_temperature: 21.6, temperature: 18 });
    add("climate.bedroom", at(day, 5.5, 0, r), "heat", { hvac_action: "heating", current_temperature: 17.6, temperature: 19 });
    add("climate.bedroom", at(day, 7.0, 0, r), "heat", { hvac_action: "idle", current_temperature: 18.9, temperature: 17 });
    // blinds up around sunrise, down around sunset (with a moment of moving)
    for (const [id, up, down] of [["cover.living_room", 7.4, 18.75], ["cover.kitchen", 7.45, 18.8]]) {
      const u = at(day, up, 3, r);
      add(id, u, "opening", { current_position: 0 });
      add(id, u + 25000, "open", { current_position: 100 });
      const d = at(day, down, 3, r);
      add(id, d, "closing", { current_position: 100 });
      add(id, d + 25000, "closed", { current_position: 0 });
    }
    // leaving for work: the front door at 07:42, the garage, the car away until the evening
    const out = at(day, 7.7, 0, r);
    span("binary_sensor.front_door", out, out + 40000);
    span("binary_sensor.hallway_motion", out - 60000, out + 30000);
    const g1 = at(day, 7.8, 2, r);
    add("cover.garage_door", g1, "opening", { current_position: 0 });
    add("cover.garage_door", g1 + 15000, "open", { current_position: 100 });
    add("cover.garage_door", g1 + 90000, "closing", { current_position: 100 });
    add("cover.garage_door", g1 + 105000, "closed", { current_position: 0 });
    add("binary_sensor.garage_car", g1 + 60000, "off");
    const g2 = at(day, 17.45, 6, r);
    add("cover.garage_door", g2, "opening", { current_position: 0 });
    add("cover.garage_door", g2 + 15000, "open", { current_position: 100 });
    add("binary_sensor.garage_car", g2 + 50000, "on");
    add("cover.garage_door", g2 + 80000, "closing", { current_position: 100 });
    add("cover.garage_door", g2 + 95000, "closed", { current_position: 0 });
    const home = g2 + 150000;
    // the second car (its own tracker, home or away only) runs errands on weekdays
    if (weekday >= 1 && weekday <= 5) {
      add("device_tracker.second_car", at(day, 8.2, 5, r), "not_home");
      add("device_tracker.second_car", at(day, 16.9, 5, r), "home");
    }
    span("binary_sensor.front_door", home, home + 30000);
    span("binary_sensor.hallway_motion", home, home + 45000);
    // the robot at ten, the washing machine from eleven to twenty to one, home office upstairs
    // the robot reports the room it cleans (the trail through the rooms follows it)
    const v0 = at(day, 10.0, 1, r);
    ["Living room", "Dining room", "Kitchen", "Hallway"].forEach((room, i) => {
      const t = v0 + i * 690000;
      add("vacuum.robbie", t, "cleaning", { current_room: room });
      cleaned = { ...cleaned, [room]: Math.round(t / 1000) };
      add("sensor.robot_room", t, room, { cleaned, task_rooms: [] });
    });
    add("vacuum.robbie", at(day, 10.8, 2, r), "returning");
    add("vacuum.robbie", at(day, 10.87, 2, r), "docked");
    span("binary_sensor.living_room_camera_motion", at(day, 10.1, 1, r), at(day, 10.7, 1, r));
    light("light.desk", at(day, 8.6, 5, r), at(day, 12.2, 5, r), { brightness: 200, color_mode: "color_temp", color_temp_kelvin: 4500 });
    light("light.desk", at(day, 13.2, 5, r), at(day, 16.8, 5, r), { brightness: 200, color_mode: "color_temp", color_temp_kelvin: 4500 });
    // the bathroom window open in the afternoon; at three a shower comes down for forty minutes
    span("binary_sensor.bath_window", at(day, 14.5, 4, r), at(day, 16.0, 4, r));
    add("weather.home", day + 7 * 3600000, "partlycloudy", { temperature: 19, humidity: 60, cloud_coverage: 40, wind_speed: 9, wind_speed_unit: "km/h" });
    add("weather.home", day + 11 * 3600000, "sunny", { temperature: 24, humidity: 60, cloud_coverage: 15, wind_speed: 11, wind_speed_unit: "km/h" });
    add("weather.home", day + 14.5 * 3600000, "cloudy", { temperature: 20, humidity: 60, cloud_coverage: 80, wind_speed: 18, wind_speed_unit: "km/h" });
    add("weather.home", day + 15 * 3600000, "rainy", { temperature: 18, humidity: 60, cloud_coverage: 95, wind_speed: 22, wind_speed_unit: "km/h" });
    add("weather.home", day + (15 + 40 / 60) * 3600000, "cloudy", { temperature: 18, humidity: 60, cloud_coverage: 70, wind_speed: 14, wind_speed_unit: "km/h" });
    add("weather.home", day + 17 * 3600000, "partlycloudy", { temperature: 17, humidity: 60, cloud_coverage: 35, wind_speed: 8, wind_speed_unit: "km/h" });
    add("weather.home", day + 19.5 * 3600000, "clear-night", { temperature: 15, humidity: 60, cloud_coverage: 10, wind_speed: 5, wind_speed_unit: "km/h" });
    // the water sensor in the bathroom on Saturday morning
    if (weekday === 6) span("binary_sensor.bath_leak", at(day, 10 + 5 / 60, 0, r), at(day, 10.4, 0, r));
    // evening: kitchen and dining, children's room, living room, TV from quarter past eight
    light("light.kitchen_left_side", at(day, 18.0, 5, r), at(day, 20.9, 5, r), { brightness: 230, color_mode: "hs", rgb_color: [255, 70, 40] });
    light("light.kitchen_right_side", at(day, 18.0, 5, r), at(day, 20.9, 5, r), { brightness: 230, color_mode: "hs", rgb_color: [60, 110, 255] });
    light("light.dining_table", at(day, 18.5, 4, r), at(day, 19.6, 4, r), { brightness: 140, color_mode: "color_temp", color_temp_kelvin: 2700 });
    light("light.kids_room", at(day, 18.9, 5, r), at(day, 20.25, 5, r), { brightness: 150, color_mode: "color_temp", color_temp_kelvin: 3000 });
    light("light.living_room_ceiling", at(day, 18.6, 5, r), at(day, 20.25, 3, r), { brightness: 180, color_mode: "color_temp", color_temp_kelvin: 2700 });
    light("light.floor_lamp", at(day, 19.5, 5, r), at(day, 23.1, 4, r), { brightness: 90, color_mode: "hs", rgb_color: [255, 150, 60] });
    light("light.garden", at(day, 18.8, 2, r), at(day, 23.5, 2, r), { brightness: 170, color_mode: "color_temp", color_temp_kelvin: 2700 });
    light("light.pool", at(day, 18.8, 2, r), at(day, 22.5, 2, r), { brightness: 200, color_mode: "hs", rgb_color: [40, 200, 255] });
    light("light.front_door", at(day, 18.8, 2, r), at(day, 23.17, 1, r), { brightness: 200, color_mode: "color_temp", color_temp_kelvin: 2700 });
    const tv = at(day, 20.25, 2, r);
    add("media_player.tv", tv, "playing", { app_name: "Netflix", media_title: SHOWS[back % SHOWS.length], volume_level: 0.35 });
    add("media_player.tv", tv + 3600000, "playing", { app_name: "Netflix", media_title: SHOWS[back % SHOWS.length], volume_level: 0.45 });
    add("media_player.tv", at(day, 22.5, 4, r), "off");
    light("light.led_strip", tv, at(day, 22.5, 4, r), { brightness: 160, color_mode: "hs", rgb_color: [120, 90, 255] });
    light("light.bath", at(day, 22.6, 3, r), at(day, 22.9, 3, r), { brightness: 220, color_mode: "color_temp", color_temp_kelvin: 4000 });
    light("light.bedside", at(day, 22.9, 3, r), at(day, 23.17, 2, r), { brightness: 60, color_mode: "color_temp", color_temp_kelvin: 2700 });
    // motion in the hall at night – only in the most recent night
    if (back === 0) span("binary_sensor.hallway_motion", day + (2 + 14 / 60) * 3600000, day + (2 + 15 / 60) * 3600000);
  }
  for (const list of Object.values(ev)) list.sort((p, q) => p.t - q.t);
  return ev;
}

/** Smooth daily curves for the numeric sensors (W, °C, %), with a little seeded wobble. */
function numeric(id, t) {
  const h = hourOf(t);
  const wob = Math.sin(t / 700000) * 0.5 + Math.sin(t / 2300000) * 0.5;
  const rainy = h >= 15 && h < 15 + 40 / 60;
  const sun = Math.max(0, Math.sin((Math.PI * (h - 7.4)) / 11.3)) ** 1.5 * (rainy ? 0.15 : h > 14.5 && h < 17 ? 0.5 : 1);
  const heating = (h >= 5.5 && h < 7) || (h >= 17 && h < 21);
  const warmth = (from, peak, low) => {
    // rises while heating, cools slowly afterwards
    const since = (x) => (h >= x ? h - x : h + 24 - x);
    if (heating) return low + (peak - low) * (1 - Math.exp(-since(h < 12 ? 5.5 : 17) / 0.8));
    const after = h < 17 ? since(7) : since(21);
    return low + (peak - low) * Math.exp(-after / 4);
  };
  const tv = h >= 20.25 && h < 22.5;
  const wash = h >= 11 && h < 12 + 40 / 60;
  const office = (h >= 8.6 && h < 12.2) || (h >= 13.2 && h < 16.8);
  switch (id) {
    case "sensor.living_room_temperature":
      return warmth(0, 21.6, 19.3) + wob * 0.05;
    case "sensor.kitchen_temperature":
      return warmth(0, 22.4, 19.8) + (h >= 18 && h < 19.5 ? 1.2 : 0) + wob * 0.05;
    case "sensor.bedroom_temperature":
      return 17.6 + (h >= 5.5 && h < 8 ? 1.2 : 0) - (h >= 6.75 && h < 7.4 ? 0.8 : 0) + wob * 0.05;
    case "sensor.bath_temperature":
      return 21.5 + (h >= 6.6 && h < 7.3 ? 2.5 : 0) + (rainy ? -1.5 : 0) + wob * 0.05;
    case "sensor.hallway_temperature":
      return 19 + wob * 0.1;
    case "sensor.living_room_humidity":
      return 47 + (rainy ? 8 : 0) + wob * 2;
    case "sensor.pv_power":
      return Math.round(5200 * sun);
    case "sensor.balcony_power":
      return Math.round(600 * sun);
    case "sensor.tv_power":
      return tv ? 95 : 1;
    case "sensor.coffee_machine_power":
      return h >= 6.85 && h < 7.15 ? 0.9 : 0;
    case "sensor.fridge_power":
      return Math.floor(t / 1200000) % 3 === 0 ? 85 : 2;
    case "sensor.washing_machine_power":
      return wash ? (h < 11.35 ? 2000 : h > 12.5 ? 650 : 400) : 1;
    case "sensor.pc_power":
      return office ? 70 + wob * 15 : 2;
    case "sensor.battery_charge":
      return Math.round(Math.min(100, Math.max(12, h < 9 ? 40 - h * 2 : h < 15 ? 22 + (h - 9) * 12 : 94 - Math.max(0, h - 18) * 9)));
    case "sensor.battery_power": {
      const pv = 5800 * sun;
      return Math.round(h >= 9 && h < 15 ? -Math.min(2500, Math.max(0, pv - 600)) : h >= 18 ? 650 : 0);
    }
    case "sensor.home_power":
      return 350 + (tv ? 95 : 0) + (wash ? 900 : 0) + (office ? 70 : 0) + (heating ? 120 : 0) + (h >= 18 && h < 19.5 ? 1800 : 0);
    case "sensor.energy_today":
      return Math.round(h * 5) / 10;
    case "sensor.grid_power": {
      const use = 350 + (tv ? 95 : 0) + (wash ? 900 : 0) + (office ? 70 : 0) + (heating ? 120 : 0) + (h >= 18 && h < 19.5 ? 1800 : 0);
      const pv = 5800 * sun;
      const battery = h >= 9 && h < 15 ? -Math.min(2500, Math.max(0, pv - 600)) : h >= 18 ? 650 : 0;
      return Math.round(use - pv - battery);
    }
    case "sensor.van_charging_power":
      return h >= 18 && h < 21 ? 7400 : 0;
    case "sensor.van_charge":
      return Math.round(h < 7.8 ? 82 : h < 17.5 ? 82 - (h - 7.8) * 2 : h < 18 ? 63 : h < 21 ? 63 + (h - 18) * 6 : 81);
    default:
      return null;
  }
}

let events = null;

/** The answer for one window: the simulated entities as rows, the numeric sensors as five-minute means. */
export function demoHistory(msg, states) {
  events ??= buildEvents();
  const start = msg.start_time;
  const end = msg.end_time;
  const now = Date.now();
  const entities = {};
  const stats = {};
  const missing = [];
  for (const id of [...(msg.entity_ids ?? []), ...(msg.statistic_ids ?? [])]) {
    // people never; a car's own tracker only as home or away (as the integration answers it)
    if (id.startsWith("person.") || (id.startsWith("device_tracker.") && !(msg.car_trackers ?? []).includes(id))) continue;
    const sample = numeric(id, start * 1000);
    if (sample !== null) {
      const first = Math.ceil(start / STEP) * STEP;
      const mean = [];
      // statistics end a few minutes before now
      for (let s = first; s + STEP <= Math.min(end, now / 1000 - 120); s += STEP) mean.push(Math.round(numeric(id, (s + STEP / 2) * 1000) * 1000) / 1000);
      stats[id] = { start: first, step: STEP, mean };
      continue;
    }
    const list = events[id];
    const rows = [];
    if (list) {
      let before = null;
      for (const e of list) {
        if (e.t <= start * 1000) before = e;
        else if (e.t <= Math.min(end * 1000, now)) rows.push(e);
      }
      if (before) rows.unshift({ ...before, t: start * 1000 });
    } else if (states[id]) {
      // not simulated: it stood as it stands now all day
      rows.push({ t: start * 1000, s: states[id].state, a: null });
    }
    if (!rows.length) {
      missing.push(id);
      continue;
    }
    const tab = [];
    const keys = [];
    const t = [];
    const v = [];
    for (const r of rows) {
      const value = r.a ? [r.s, r.a] : r.s;
      const key = JSON.stringify(value);
      let k = keys.indexOf(key);
      if (k < 0) {
        k = keys.length;
        keys.push(key);
        tab.push(value);
      }
      t.push(Math.max(0, Math.round(r.t / 1000 - start)));
      v.push(k);
    }
    entities[id] = { t, v, tab };
  }
  return { day_start: start, end, oldest: null, keep_days: 10, entities, stats, missing };
}
