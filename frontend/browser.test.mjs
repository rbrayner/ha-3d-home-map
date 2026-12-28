// The built map in a real browser, with the demo house of `preview/`. Run `just build` first.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

let server, browser, origin;

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(new URL(req.url, "http://localhost").pathname);
    try {
      const body = await readFile(join(ROOT, path));
      res.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: "chrome", args: process.env.CI ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [] });
});

after(async () => {
  await browser?.close();
  server?.close();
});

// at the demo house, the moon rises on 2026-12-24 at 15:03 UTC, and sets on 2026-12-25 at 08:50 UTC
const MOON_UP = Date.UTC(2026, 11, 24, 20);
const MOON_DOWN = Date.UTC(2026, 11, 25, 12);

/** Opens the demo, small and without camera movements: the browser of CI draws with the processor.
 * `time` is the moment at the start: the clock runs on from it.
 * `outside` gets each request to another host, and `errors` each error of the page. */
async function open(query, time) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(process.env.CI ? 30000 : 8000);
  const outside = [];
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(origin) || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    outside.push(url);
    return route.abort();
  });
  if (time) await page.clock.install({ time });
  await page.goto(`${origin}/preview/index.html?lang=en&nopro&${query}`);
  await page.waitForFunction(() => {
    const host = window.fp3dPanel ?? window.fp3dCard;
    return !!host?.shadowRoot?.querySelector("fp3d-view3d")?.viewer;
  });
  await page.evaluate(() => {
    const host = window.fp3dPanel ?? window.fp3dCard;
    window.view = () => host.shadowRoot.querySelector("fp3d-view3d");
    window.calls = [];
    const real = host.hass.callService;
    host.hass = { ...host.hass, callService: (...args) => (window.calls.push(args), real(...args)) };
  });
  return { page, outside, errors };
}

/** What a tap on each lamp of the demo does: the list of the service calls. */
const tapLamps = (page) =>
  page.evaluate(() => {
    const view = window.view();
    for (const id of Object.keys(view.hass.states)) if (id.startsWith("light.")) view.onDeviceTap(id, 640, 400);
    return window.calls;
  });

test("the panel, the editor, and the extensions page contact no other host", async () => {
  const { page, outside, errors } = await open("");
  for (const [tab, element] of [["Editor", "fp3d-editor"], ["Extensions", "fp3d-extensions"]]) {
    await page.locator("neonplan3d-panel").getByRole("tab", { name: tab }).click();
    await page.locator(element).waitFor();
  }
  await page.waitForLoadState("networkidle");
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the card and its editor contact no other host", async () => {
  const { page, outside, errors } = await open("card&tt");
  await page.waitForLoadState("networkidle");
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  await page.close();
});

test("a tap on a lamp switches it now, and switches nothing in the past", async () => {
  const live = await open("");
  assert.ok((await tapLamps(live.page)).length > 0, "a tap works in the present");
  await live.page.close();

  const past = await open("tt=-3h");
  await past.page.waitForFunction(() => window.view().replay && window.view().hass);
  assert.deepEqual(await tapLamps(past.page), []);
  assert.deepEqual(past.errors, []);
  await past.page.close();
});

test("an outlet, a temperature, and the robot have a past of their own", async () => {
  const { page } = await open("tt=-3h");
  await page.waitForFunction(() => window.view().replay);
  const ids = await page.evaluate(() => {
    const spec = window.view().historyEntities().entities;
    return ["switch.", "sensor.", "climate.", "vacuum.", "light."].filter((kind) => !spec.some((id) => id.startsWith(kind)));
  });
  assert.deepEqual(ids, []);
  await page.close();
});

test("the Christmas tree and the fairy lights are lit when their own outlet is on, and dark when it is off", async () => {
  const { page, errors } = await open("");
  const lit = () => page.evaluate(() => [...window.view().viewer.blinking.values()].map(({ lights }) => lights.lit));
  assert.deepEqual(await lit(), [true, true]);
  await page.evaluate(() => {
    const view = window.view();
    view.hass = { ...view.hass, states: { ...view.hass.states, "switch.christmas_tree": { ...view.hass.states["switch.christmas_tree"], state: "off" } } };
  });
  // the view waits for its opening camera movement before it shows a new state
  await page.waitForFunction(() => !window.view().viewer.blinking.get("tree").lights.lit);
  assert.deepEqual(await lit(), [false, true]);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the color of the Christmas lights is a choice in the editor", async () => {
  const { page, errors } = await open("");
  await page.locator("neonplan3d-panel").getByRole("tab", { name: "Editor" }).click();
  const editor = page.locator("fp3d-editor");
  await editor.waitFor();
  await editor.evaluate((el) => el.selectFrom3d("furniture", "fairy"));
  const color = editor.getByLabel("Color of the lights");
  assert.equal(await color.inputValue(), "");
  await color.selectOption({ label: "Warm white" });
  assert.equal(await editor.evaluate((el) => el.floor.furniture.find((f) => f.id === "fairy").variant), "warm");
  assert.deepEqual(errors, []);
  await page.close();
});

test("a lit TV shows a moving scene with the option, and a dark one nothing", async () => {
  const { page, errors } = await open("card");
  const count = (n) => page.waitForFunction((n) => window.view().viewer.tvScenes.size === n, n);
  const option = (tv_screens) => page.evaluate((tv_screens) => window.fp3dCard.setConfig({ ...window.fp3dCard._config, tv_screens }), tv_screens);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await page.evaluate(() => window.view().viewer.tvScenes.size), 0);
  await option("films");
  await count(1);
  const frame = () => page.evaluate(() => [...window.view().viewer.tvScenes.values()][0].ctx.canvas.toDataURL());
  const first = await frame();
  await page.waitForFunction((first) => [...window.view().viewer.tvScenes.values()][0].ctx.canvas.toDataURL() !== first, first);
  await option({ "media_player.tv": "glow" });
  await count(0);
  await option("random");
  await count(1);
  await page.evaluate(() => {
    const card = window.fp3dCard;
    card.hass = { ...card.hass, states: { ...card.hass.states, "media_player.tv": { ...card.hass.states["media_player.tv"], state: "off" } } };
  });
  await count(0);
  assert.equal(await page.evaluate(() => window.view().viewer.sceneTimer), undefined);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the button Cleaning colors the floors, now and in the past", async () => {
  const { page, errors } = await open("card&tt");
  const card = page.locator("neonplan3d-card");
  await card.getByRole("button", { name: "Cleaning", exact: true }).click();
  await page.waitForFunction(() => window.view().viewer.roomTint?.size >= 4);
  await card.locator(".fp3d-legend", { hasText: "Robot cleaning" }).waitFor();

  await card.getByRole("button", { name: "Time travel" }).click();
  // in the past, the sensor has the times of that moment
  await page.waitForFunction(() => {
    const { replay, hass, viewer } = window.view();
    const times = Object.values(hass.states["sensor.robot_room"]?.attributes.cleaned ?? {});
    return replay && times.length && times.every((time) => time * 1000 <= replay.t) && viewer.roomTint?.size > 0;
  });
  assert.deepEqual(errors, []);
  await page.close();
});

test("the energy panel shows the values of now and of the past, and calls no service", async () => {
  const { page, errors } = await open("card&tt");
  const card = page.locator("neonplan3d-card");
  const panel = card.locator("fp3d-energy-panel");
  // a small card starts with only the power now
  await panel.getByRole("button", { expanded: false }).click();
  await panel.getByText("9.4 kWh").waitFor();
  await panel.getByText("$3.01").waitFor();

  await card.getByRole("button", { name: "Time travel" }).click();
  await page.waitForFunction(() => window.view().replay && window.view().hass.states["sensor.energy_today"].state !== "9.4");
  const past = await page.evaluate(() => Number(window.view().hass.states["sensor.energy_today"].state).toFixed(1).replace(".0", ""));
  await panel.getByText(`${past} kWh`, { exact: true }).waitFor();
  // the open panel has room for its values, and ends above the buttons
  const box = await panel.boundingBox();
  const buttons = await card.locator(".fp3d-card-controls").boundingBox();
  assert.ok(box.height > 100, `the panel is ${box.height} px high`);
  assert.ok(box.y + box.height <= buttons.y, "the panel is over the buttons");

  await panel.getByTitle("Open the energy page").click();
  assert.equal(await page.evaluate(() => location.pathname), "/energy");
  assert.deepEqual(await page.evaluate(() => window.calls), []);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the weather panel shows the outside, the inside, and the next hours, and only the past in time travel", async () => {
  const { page, errors } = await open("card&tt&weather=snowy&temperature=-3");
  const card = page.locator("neonplan3d-card");
  const panel = card.locator("fp3d-weather-panel");
  await panel.getByText("-3°", { exact: true }).waitFor();
  await panel.getByText("Living room").waitFor();
  await panel.getByText("Snow", { exact: true }).waitFor();
  assert.equal(await panel.locator("li").count(), 0);
  await panel.getByRole("button", { expanded: false }).click();
  await panel.getByText("Humidity 58%").waitFor();
  assert.equal(await panel.locator("li").count(), 5);

  await card.getByRole("button", { name: "Time travel" }).click();
  await page.waitForFunction(() => window.view().replay && window.view().hass.states["weather.home"].state !== "snowy");
  const past = await page.evaluate(() => window.view().hass.states["weather.home"].attributes.temperature);
  await panel.getByText(`${past}°`, { exact: true }).waitFor();
  assert.equal(await panel.locator("li").count(), 0);
  assert.deepEqual(await page.evaluate(() => window.calls), []);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the warnings do not cover the weather panel", async () => {
  const { page } = await open("card&alerts");
  await page.setViewportSize({ width: 1500, height: 700 });
  await page.evaluate(() => (window.fp3dCard.style.cssText = "position:fixed;inset:0;z-index:99"));
  await page.locator(".fp3d-alert-banner").waitFor();
  await page.waitForFunction(() => {
    const panel = window.fp3dCard.shadowRoot.querySelector("fp3d-weather-panel").getBoundingClientRect();
    return panel.width > 0 && panel.right < window.view().shadowRoot.querySelector(".fp3d-alert-banner").getBoundingClientRect().left;
  });
  await page.close();
});

test("a storm has lightning in the sky, and none with less motion", async () => {
  const { page, errors } = await open("card&weather=lightning-rainy");
  const strike = () => page.evaluate(() => !!window.view().viewer.sky.strike);
  const show = () => page.evaluate(() => {
    window.fp3dCard.setConfig({ ...window.fp3dCard._config, quality: "high" });
    window.view().viewer.sky.animate();
  });
  await show();
  await page.waitForFunction(() => window.view().viewer.sky.input?.lightning && !window.view().viewer.lowQuality);
  await show();
  assert.equal(await strike(), false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await show();
  assert.equal(await strike(), true);
  // the lightning that is due comes, and then a new one waits
  const next = await page.evaluate(() => (window.view().viewer.sky.strike.at = 0) || performance.now());
  await page.waitForFunction((now) => window.view().viewer.sky.strike.at > now + 3000, next);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the moon is at its real place, now and in the past, and an option hides it", async () => {
  const { page, errors } = await open("card&tt", MOON_UP);
  const moon = () => page.evaluate(() => window.view().viewer.moonFx.group.getObjectByName("moon")?.position.toArray() ?? null);
  await page.waitForFunction(() => window.view().viewer.moonFx.group.getObjectByName("moon"));
  const now = await moon();
  assert.match(await page.evaluate(() => window.view().viewer.moon.label), /^[A-Z][a-z]+ [a-z]+ · \d+%$/);
  assert.ok(await page.evaluate(() => window.view().viewer.moonFx.group.getObjectByName("moon-phase").visible));

  await page.locator("neonplan3d-card").getByRole("button", { name: "Time travel" }).click();
  await page.waitForFunction(() => window.view().replay);
  await page.waitForFunction((before) => window.view().viewer.moonFx.group.getObjectByName("moon")?.position.x !== before[0], now);

  await page.evaluate(() => window.fp3dCard.setConfig({ ...window.fp3dCard._config, moon: false }));
  await page.waitForFunction(() => !window.view().viewer.moonFx.group.children.length);
  assert.deepEqual(errors, []);
  await page.close();
});

test("at night the moon shines through a window, not through a closed cover, and an option stops it", async () => {
  const { page, errors } = await open("card", MOON_UP);
  await page.waitForFunction(() => window.view().viewer.moonFx.group.getObjectByName("moon"));
  // a full moon in front of the first window outside, at night
  const patch = (cover, light = true) => page.evaluate(([cover, light]) => {
    const v = window.view().viewer;
    const fv = v.floors[0];
    const info = fv.geo.openings.find((o) => o.opening.type === "window" && o.exterior);
    const north = v.building.settings.north ?? 0;
    const azimuth = (Math.atan2(-info.toRoom[0], info.toRoom[1]) * 180 / Math.PI - north + 720) % 360;
    fv.openings = new Map(fv.geo.openings.map((o) => [o.opening.id, { open: 0, tilt: 0, cover }]));
    v.setSun({ azimuth: 0, elevation: -30 });
    v.setMoon({ ...v.moon, now: { ...v.moon.now, azimuth, elevation: 35, phase: 0.5 } }, true, light);
    const color = fv.sunMesh.geometry.getAttribute("color");
    return { visible: fv.sunMesh.visible, blue: !!color?.count && Math.max(...color.array.filter((_, i) => i % 3 === 2)) > Math.max(...color.array.filter((_, i) => i % 3 === 0)) };
  }, [cover, light]);
  assert.deepEqual(await patch(0), { visible: true, blue: true });
  assert.equal((await patch(1)).visible, false);
  assert.equal((await patch(0, false)).visible, false);
  await page.evaluate(() => window.fp3dCard.setConfig({ ...window.fp3dCard._config, moonlight: false }));
  await page.waitForFunction(() => window.view().moonlight === false);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the moon moves with the clock, also when nothing changes in Home Assistant", async () => {
  const { page, errors } = await open("card", MOON_UP);
  await page.waitForFunction(() => window.view().viewer.moonFx.group.getObjectByName("moon"));
  const before = await page.evaluate(() => {
    window.view().syncDevices = () => {};
    return window.view().viewer.moon.now;
  });
  await page.clock.fastForward("10:00");
  await page.waitForFunction((t) => window.view().viewer.moon.now.t >= t + 600_000, before.t);
  // the sky turns by 15 degrees in an hour
  const after = await page.evaluate(() => window.view().viewer.moon.now);
  assert.ok(after.azimuth - before.azimuth > 1.5, `${before.azimuth} ${after.azimuth}`);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the moon and its way are in the view only while the moon is above the horizon", async () => {
  const { page, errors } = await open("card", MOON_DOWN);
  const parts = () => page.evaluate(() => window.view().viewer.moonFx.group.children.length);
  await page.waitForFunction(() => window.view().viewer.moon);
  assert.equal(await parts(), 0);
  // up to the next rise, on 2026-12-25 after 16:00 UTC
  await page.clock.fastForward("06:00:00");
  await page.waitForFunction(() => window.view().viewer.moonFx.group.getObjectByName("moon"));
  assert.deepEqual(errors, []);
  await page.close();
});

test("without its history, time travel switches nothing, and opens no window of the present", async () => {
  const { page, errors } = await open("card&tt");
  await page.evaluate(() => {
    const card = window.fp3dCard;
    const real = card.hass.callWS;
    card.setConfig({ ...card._config, device_actions: { "light.living_room_ceiling": { tap: { action: "more_info" } } } });
    card.hass = { ...card.hass, callWS: (msg) => (msg.type.includes("timetravel") ? Promise.reject({ code: "no_recorder", message: "x" }) : real(msg)) };
    window.infos = 0;
    window.addEventListener("hass-more-info", () => window.infos++);
  });
  await page.locator("neonplan3d-card").getByRole("button", { name: "Time travel" }).click();
  await page.waitForFunction(() => window.view().replay);
  const refused = await page.evaluate(() => {
    try {
      window.view().hass.callService("light", "turn_on", {});
    } catch (err) {
      return err.name;
    }
  });
  assert.equal(refused, "ReplayReadOnly");

  const gangs = await page.evaluate(async () => {
    const view = window.view();
    const wall = view.building.floors.flatMap((f) => f.furniture).find((f) => f.type === "wall_switch");
    view._gangMenu = { furnitureId: wall.id, x: 10, y: 10 };
    await view.updateComplete;
    view.onDeviceTap("light.living_room_ceiling", 10, 10);
    return [...view.shadowRoot.querySelectorAll(".fp3d-gang-menu button")].map((b) => b.disabled);
  });
  assert.deepEqual(gangs, [true, true]);
  assert.equal(await page.evaluate(() => window.infos), 0);
  assert.deepEqual(await page.evaluate(() => window.calls), []);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the symbol of a robot is lit while its sensor does not say that it rests", async () => {
  const { page, errors } = await open("card");
  const lit = (state) =>
    page.evaluate((text) => {
      const card = window.fp3dCard;
      const view = window.view();
      if (!card._config.idle_states) card.setConfig({ ...card._config, idle_states: { "sensor.robot_text": ["On the dock"] } });
      const robot = view.building.floors.flatMap((f) => f.furniture).find((f) => f.type === "robot_vacuum");
      robot.extra = "sensor.robot_text";
      const states = { ...card.hass.states, "vacuum.robbie": { ...card.hass.states["vacuum.robbie"], state: "docked" } };
      states["sensor.robot_text"] = { entity_id: "sensor.robot_text", state: text, attributes: {}, last_changed: "", last_updated: "" };
      card.hass = { ...card.hass, states };
    }, state);
  const active = (wanted) => page.waitForFunction((w) => window.view().viewer.devices.find((m) => m.id === "vacuum.robbie")?.active === w, wanted);
  await lit("Drying the mop");
  await active(true);
  await lit("On the dock");
  await active(false);
  assert.deepEqual(errors, []);
  await page.close();
});
