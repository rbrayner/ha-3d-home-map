import assert from "node:assert/strict";
import { test } from "node:test";
import { deviceClass } from "./device-class.ts";

const UA = {
  fire: "Mozilla/5.0 (Linux; Android 9; KFMAWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 like Chrome/120.0.6099.230 Safari/537.36",
  androidPhone: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 12; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  webview: "Mozilla/5.0 (Linux; Android 11; Lenovo TB-X606F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/118.0.0.0 Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1",
  ipadDesktopMode: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15",
  companionIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Home Assistant/2024.10",
  windowsEdge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
  linuxFirefox: "Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0",
};

test("device class from the User-Agent, screen and touch", () => {
  assert.equal(deviceClass(UA.fire, 600, 5), "tablet");
  assert.equal(deviceClass(UA.androidPhone, 412, 5), "phone");
  assert.equal(deviceClass(UA.androidTablet, 800, 10), "tablet");
  assert.equal(deviceClass(UA.iphone, 390, 5), "phone");
  assert.equal(deviceClass(UA.ipadDesktopMode, 820, 5), "tablet");
  assert.equal(deviceClass(UA.ipadDesktopMode, 900, 0), "desktop");
  assert.equal(deviceClass(UA.windowsEdge, 1080, 0), "desktop");
});
