// The moving pictures of the card option `tv_screens`, drawn on a small canvas on the screen of a TV. Each scene is a
// drawing of our own from the time alone: no video, no file, and no request to any host. Loaded when a TV needs it.

import { AdditiveBlending, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Texture } from "three";
import { sceneAt, type SceneName } from "../tv-screens.ts";

type Ctx = CanvasRenderingContext2D;
type Stops = readonly [number, string][];

const W = 192;
const H = 108;
const TAU = Math.PI * 2;
/** How strong the light of a screen on the wall is. */
const LIGHT = 0.5;

/** A number from 0 to 1 that looks like chance, always the same for the same `n`. */
const rnd = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** 0 to 1, again and again. */
const loop = (v: number): number => v - Math.floor(v);

function fill(c: Ctx, stops: Stops, y0 = 0, y1 = H): void {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, y0, W, y1 - y0);
}

function disc(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/** A soft light. `color` is "r,g,b". */
function glow(c: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function shape(c: Ctx, color: string, points: readonly (readonly [number, number])[]): void {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** Hills from the left to the right, filled down to the lower edge. */
function hills(c: Ctx, color: string, height: (x: number) => number): void {
  const points: [number, number][] = [[0, H]];
  for (let x = 0; x <= W; x += 4) points.push([x, height(x)]);
  shape(c, color, [...points, [W, H]]);
}

function stars(c: Ctx, t: number, count: number, drift = 0): void {
  for (let i = 0; i < count; i++) {
    c.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * rnd(i + 0.3) + 0.25 * Math.sin(t * (1 + rnd(i)) + i)})`;
    c.fillRect(loop(rnd(i + 9) + t * drift * (0.4 + rnd(i))) * W, rnd(i + 50) * H, 1, 1);
  }
}

/** A volcano at night, and a dark tower with a fire on its top. A small group walks along the ridge. */
function volcano(c: Ctx, t: number): void {
  const flash = loop(t / 7.3) < 0.02 || loop(t / 11.9 + 0.4) < 0.015;
  fill(c, [[0, flash ? "#5a3a3a" : "#14060a"], [0.6, "#4a120c"], [1, "#a8320c"]]);
  const beat = 0.75 + 0.25 * Math.sin(t * 1.7) * Math.sin(t * 0.6 + 1);
  glow(c, 128, 38, 58, "255,90,20", 0.75 * beat);
  for (let i = 0; i < 9; i++) {
    const up = loop(t * 0.05 + i / 9);
    disc(c, 128 + (up * 60 + 6) * (rnd(i) - 0.3), 36 - up * 44, 5 + up * 13, `rgba(26,12,14,${0.6 * (1 - up)})`);
  }
  for (let i = 0; i < 16; i++) {
    const up = loop(t * (0.35 + 0.2 * rnd(i)) + rnd(i + 4));
    c.fillStyle = `rgba(255,${150 + 80 * rnd(i)},60,${1 - up})`;
    c.fillRect(128 + (rnd(i + 8) - 0.5) * 70 * up, 40 - 70 * up * (1 - up) * (0.5 + rnd(i + 2)), 1.6, 1.6);
  }
  shape(c, "#1b0b0c", [[70, H], [118, 40], [122, 42], [134, 42], [138, 39], [190, H]]);
  c.lineWidth = 2;
  for (const [i, path] of [[[126, 42], [122, 58], [128, 72], [118, 96]], [[131, 42], [136, 60], [132, 76], [146, 100]]].entries()) {
    c.strokeStyle = `rgba(255,${100 + 60 * Math.sin(t * 2 + i * 2)},20,0.95)`;
    c.beginPath();
    path.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  shape(c, "#0b0507", [[30, H], [35, 50], [32, 34], [36, 40], [37, 26], [40, 36], [43, 26], [44, 40], [48, 34], [45, 50], [50, H]]);
  glow(c, 40, 30, 13 + 2 * Math.sin(t * 5), "255,120,20", 0.9);
  disc(c, 40, 30, 2.2, "#ffd27a");
  const ridge = (x: number) => 92 + 4 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.13);
  hills(c, "#050304", ridge);
  c.fillStyle = "#050304";
  for (let i = 0; i < 9; i++) {
    const x = loop(t * 0.012 + i * 0.045) * (W + 20) - 10;
    const tall = i === 3 ? 8 : i % 3 === 1 ? 4.5 : 6.5;
    c.fillRect(x, ridge(x) - tall + Math.abs(Math.sin(t * 4 + i)) * 0.8, 2.4, tall + 2);
  }
}

/** Dunes under two moons. Sometimes a giant worm goes through the sand. */
function desert(c: Ctx, t: number): void {
  fill(c, [[0, "#6b3414"], [0.5, "#d9822b"], [0.75, "#ffc873"]], 0, H);
  disc(c, 44, 24, 9, "#ffe9c4");
  disc(c, 47, 22, 8, "#e39a48");
  disc(c, 66, 15, 4, "#fff1d8");
  hills(c, "#c0752c", (x) => 62 + 6 * Math.sin(x * 0.035 + 1) + 2 * Math.sin(x * 0.09));
  // the worm: it comes up, goes over in an arc, and goes down again
  const p = loop(t / 16) * 2.2;
  if (p < 1.6) {
    const turn = (k: number) => Math.PI * (1 - (p - k * 0.6));
    for (let i = 22; i >= 0; i--) {
      const a = turn(i / 22);
      if (a < 0 || a > Math.PI) continue;
      const [x, y] = [116 + Math.cos(a) * 42, 80 - Math.sin(a) * 50];
      disc(c, x, y, 9.5 - i * 0.12, i % 2 ? "#5b371d" : "#74492a");
      if (i) continue;
      disc(c, x, y, 7, "#2a130a");
      for (let k = 0; k < 10; k++) disc(c, x + Math.cos((k / 10) * TAU) * 6, y + Math.sin((k / 10) * TAU) * 6, 0.9, "#ffe2b0");
    }
    for (const side of [74, 158]) for (let i = 0; i < 10; i++) {
      const up = loop(t * 0.8 + rnd(i + side));
      disc(c, side + (rnd(i) - 0.5) * 34, 82 - up * 18 * rnd(i + 3), 2 + up * 5, `rgba(255,205,130,${0.45 * (1 - up)})`);
    }
  }
  hills(c, "#9a561f", (x) => 82 + 7 * Math.sin(x * 0.028 + 3.4) + 1.5 * Math.sin(x * 0.11 + 1));
  hills(c, "#5d3113", (x) => 98 - 9 * Math.exp(-((x - 30) ** 2) / 900) + 2 * Math.sin(x * 0.06));
  shape(c, "#1f1008", [[27, 91], [28.5, 80], [31.5, 80], [35 + 2 * Math.sin(t * 3), 91]]);
  disc(c, 30, 78.5, 1.9, "#1f1008");
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(255,225,170,${0.15 + 0.3 * rnd(i)})`;
    c.fillRect(loop(rnd(i) + t * (0.15 + 0.2 * rnd(i + 7))) * W, 58 + 50 * rnd(i + 2) + Math.sin(t + i), 4 + 8 * rnd(i + 5), 0.7);
  }
}

/** A castle with many towers at a lake, under a full moon. Candles hang in the air, and somebody flies on a broom. */
function castle(c: Ctx, t: number): void {
  fill(c, [[0, "#070b24"], [0.7, "#253a72"], [1, "#4a5f98"]]);
  stars(c, t, 45);
  glow(c, 146, 26, 34, "190,205,255", 0.5);
  disc(c, 146, 26, 11, "#f4f1dc");
  hills(c, "#0b1130", (x) => 80 - 22 * Math.exp(-((x - 74) ** 2) / 1500) - 3 * Math.sin(x * 0.07));
  const dark = "#090c20";
  const towers = [[46, 50, 8], [57, 38, 7], [68, 26, 9], [80, 42, 8], [90, 32, 6], [100, 52, 9]] as const;
  c.fillStyle = dark;
  c.fillRect(44, 56, 64, 26);
  towers.forEach(([x, y, w], n) => {
    c.fillStyle = dark;
    c.fillRect(x, y, w, 80 - y);
    shape(c, dark, [[x - 1.5, y], [x + w / 2, y - 14], [x + w + 1.5, y]]);
    for (let k = 0; k < 4; k++) {
      if (rnd(n * 9 + k) < 0.2) continue;
      c.fillStyle = `rgba(255,205,105,${0.72 + 0.28 * Math.sin(t * (2 + rnd(k + n)) + k * 3 + n)})`;
      c.fillRect(x + w / 2 - 1, y + 5 + k * 8, 1.8, 3);
    }
  });
  fill(c, [[0, "#182450"], [1, "#060a1c"]], 82, H);
  for (let i = 0; i < 18; i++) {
    const y = 84 + i * 1.3;
    c.fillStyle = `rgba(244,241,220,${0.32 - i * 0.012})`;
    c.fillRect(146 - 5 + 4 * Math.sin(t * 1.6 + i * 1.3) - i * 0.2, y, 9 + i * 0.4, 0.8);
    c.fillStyle = `rgba(255,205,105,${0.2 - i * 0.009})`;
    c.fillRect(50 + rnd(i) * 52 + Math.sin(t + i), y, 4, 0.8);
  }
  for (let i = 0; i < 8; i++) {
    const [x, y] = [8 + i * 25 + 3 * Math.sin(i * 5), 60 + 24 * rnd(i + 3) + 2.5 * Math.sin(t * 0.8 + i * 2)];
    glow(c, x, y, 8, "255,190,90", 0.55 + 0.2 * Math.sin(t * 7 + i * 4));
    c.fillStyle = "#fff3d0";
    c.fillRect(x - 0.7, y, 1.4, 5);
  }
  // across the moon every 14 seconds
  const f = loop(t / 14);
  const [x, y] = [W + 20 - f * (W + 40), 22 + 7 * Math.sin(f * 9)];
  shape(c, "#04050f", [[x - 9, y], [x + 6, y + 1], [x + 12, y - 1.5], [x + 12, y + 3], [x + 6, y + 2], [x - 9, y + 1]]);
  shape(c, "#04050f", [[x - 2, y], [x - 1, y - 6], [x + 1.5, y - 6], [x + 9, y - 2 + Math.sin(t * 9)], [x + 3, y + 1]]);
  disc(c, x - 0.5, y - 7.5, 1.8, "#04050f");
}

/** A big ship over a planet, and small ones that fire red and green light. */
function spaceBattle(c: Ctx, t: number): void {
  fill(c, [[0, "#02030a"], [1, "#070a1a"]]);
  stars(c, t, 80, -0.02);
  glow(c, 34, 122, 74, "90,150,255", 0.5);
  disc(c, 34, 122, 52, "#27538a");
  disc(c, 42, 130, 50, "#10233f");
  const s = 6 * Math.sin(t * 0.09);
  shape(c, "#8d97a6", [[70 + s, 36], [196 + s, 8], [204 + s, 30]]);
  shape(c, "#5b6472", [[70 + s, 36], [204 + s, 30], [198 + s, 46]]);
  shape(c, "#a7b0bd", [[158 + s, 17], [162 + s, 4], [178 + s, 3], [182 + s, 12]]);
  for (let i = 0; i < 16; i++) {
    c.fillStyle = `rgba(255,240,190,${0.4 + 0.5 * rnd(i + Math.floor(t * 2))})`;
    c.fillRect(100 + s + i * 6, 34 - rnd(i) * 2 + i * 0.1, 1.2, 0.9);
  }
  for (let i = 0; i < 6; i++) {
    const friend = i % 2 === 0;
    const go = loop(t * (0.1 + 0.05 * rnd(i)) + rnd(i + 3));
    const x = friend ? go * (W + 40) - 20 : W + 20 - go * (W + 40);
    const y = 50 + 44 * rnd(i + 6) + 9 * Math.sin(t * 1.1 + i * 2);
    const d = friend ? 1 : -1;
    const shot = loop(t * 1.3 + rnd(i));
    c.strokeStyle = friend ? "#ff4a3a" : "#4dff6a";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x + d * (6 + shot * 90), y - shot * 6);
    c.lineTo(x + d * (16 + shot * 90), y - shot * 6 - 0.7);
    c.stroke();
    if (friend) {
      shape(c, "#dfe4ea", [[x + 7, y], [x - 5, y - 1.8], [x - 5, y + 1.8]]);
      shape(c, "#aeb7c2", [[x - 1, y], [x - 6, y - 6], [x - 3, y - 6]]);
      shape(c, "#aeb7c2", [[x - 1, y], [x - 6, y + 6], [x - 3, y + 6]]);
      glow(c, x - 7, y, 5, "255,140,90", 0.9);
    } else {
      c.fillStyle = "#7c8796";
      c.fillRect(x - 0.6, y - 1, 1.2, 2);
      shape(c, "#8e99a8", [[x - 5, y - 5], [x, y - 2], [x + 5, y - 5], [x + 2, y], [x + 5, y + 5], [x, y + 2], [x - 5, y + 5], [x - 2, y]]);
      disc(c, x, y, 2, "#c5ced9");
    }
  }
  for (let i = 0; i < 3; i++) {
    const n = Math.floor(t / 2.3 + i / 3);
    const age = loop(t / 2.3 + i / 3) * 3;
    if (age > 1) continue;
    const [x, y] = [30 + 140 * rnd(n + i * 7), 34 + 56 * rnd(n * 3 + i)];
    glow(c, x, y, 5 + age * 17, "255,190,90", 1 - age);
    disc(c, x, y, 3.5 * (1 - age), "#fff6da");
  }
}

/** A black hole with its ring of light. A small ship that turns goes past it. */
function blackHole(c: Ctx, t: number): void {
  fill(c, [[0, "#010103"], [1, "#05060c"]]);
  stars(c, t, 90, 0.004);
  const [x, y] = [104, 52];
  glow(c, x, y, 78, "255,170,90", 0.33);
  c.save();
  c.translate(x, y);
  c.rotate(-0.12);
  // the light from behind, bent over the top and under it
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = `rgba(255,${205 - i * 11},${150 - i * 13},${0.75 - i * 0.075})`;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, 24 + i * 1.3 + 0.4 * Math.sin(t * 2 + i), 0, TAU);
    c.stroke();
  }
  disc(c, 0, 0, 23, "#000000");
  const ring = (from: number, to: number) => {
    for (let i = 0; i < 12; i++) {
      c.strokeStyle = `rgba(255,${238 - i * 10},${205 - i * 15},${0.85 - i * 0.06})`;
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(0, 0, 30 + i * 3.4, 2.6 + i * 0.42, 0, from, to);
      c.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const a = loop(rnd(i) + t * (0.16 - 0.08 * rnd(i + 2))) * TAU;
      if (a < from || a > to) continue;
      const r = 30 + 37 * rnd(i + 2);
      c.fillStyle = `rgba(255,255,235,${0.5 + 0.4 * rnd(i + 5)})`;
      c.fillRect(Math.cos(a) * r - 2, Math.sin(a) * r * 0.105, 4, 0.9);
    }
  };
  ring(0, Math.PI);
  c.restore();
  const go = loop(t / 40);
  c.save();
  c.translate(-14 + go * (W + 28), 88 - 26 * go);
  c.rotate(t * 0.9);
  c.strokeStyle = "#d5dbe4";
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 0, 6, 0, TAU);
  c.stroke();
  c.fillStyle = "#eef2f7";
  for (let i = 0; i < 12; i++) c.fillRect(Math.cos((i / 12) * TAU) * 6 - 1, Math.sin((i / 12) * TAU) * 6 - 1, 2, 2);
  c.fillRect(-6, -0.5, 12, 1);
  c.restore();
}

/** The sun goes down behind the sea and the mountains. */
function landscape(c: Ctx, t: number): void {
  const low = 0.5 - 0.5 * Math.cos((t / 60) * TAU);
  fill(c, [[0, "#23316e"], [0.55, "#c9577a"], [1, "#ffb562"]], 0, 66);
  const y = 40 + 20 * low;
  glow(c, 96, y, 52, "255,220,140", 0.75);
  disc(c, 96, y, 10, "#fff0b8");
  for (let i = 0; i < 5; i++) {
    const x = loop(rnd(i) + t * 0.006 * (1 + rnd(i + 1))) * (W + 60) - 30;
    for (let k = 0; k < 4; k++) disc(c, x + k * 7, 12 + 24 * rnd(i + 4) + (k % 2) * 2, 4 + 2 * rnd(i + k), "rgba(255,205,195,0.28)");
  }
  for (const [color, base, high, step] of [["#6d4a7d", 60, 20, 0.05], ["#43325f", 64, 13, 0.08]] as const) {
    const points: [number, number][] = [[0, 67]];
    for (let x = 0; x <= W; x += 6) points.push([x, base - high * Math.abs(Math.sin(x * step + high)) * (Math.abs(x - 96) / 96)]);
    shape(c, color, [...points, [W, 67]]);
  }
  fill(c, [[0, "#b8566f"], [1, "#1c2456"]], 66, H);
  for (let i = 0; i < 34; i++) {
    const w = 66 + i * 1.25;
    c.fillStyle = `rgba(255,225,150,${0.5 - i * 0.012})`;
    c.fillRect(96 - 7 - i * 0.4 + 5 * Math.sin(t * 1.4 + i * 1.7), w, 14 + i * 0.7 * rnd(i), 0.9);
    c.fillStyle = "rgba(255,190,190,0.16)";
    c.fillRect(loop(rnd(i + 2) + t * 0.01) * W, w, 12, 0.7);
  }
  c.strokeStyle = "#2a2048";
  c.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const [x, b, flap] = [loop(t * 0.02 + i * 0.04) * (W + 30) - 15, 26 + (i % 3) * 4, 2.5 * Math.sin(t * 6 + i)];
    c.beginPath();
    c.moveTo(x - 4, b - flap);
    c.lineTo(x, b);
    c.lineTo(x + 4, b - flap);
    c.stroke();
  }
}

/** Fish, plants, and bubbles. */
function aquarium(c: Ctx, t: number): void {
  fill(c, [[0, "#1fb6d6"], [0.5, "#0b6ea8"], [1, "#06305c"]]);
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 38 + 8 * Math.sin(t * 0.3 + i);
    shape(c, `rgba(200,250,255,${0.09 + 0.05 * Math.sin(t * 0.8 + i * 2)})`, [[x, 0], [x + 12, 0], [x - 16, H], [x - 42, H]]);
  }
  hills(c, "#c9a66b", (x) => 99 + 2 * Math.sin(x * 0.08));
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 22 + 6 * rnd(i);
    c.strokeStyle = i % 2 ? "#1f9d55" : "#2fc46b";
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, 101);
    for (let k = 1; k <= 6; k++) c.lineTo(x + Math.sin(t * 1.3 + i + k * 0.7) * k * 0.9, 101 - k * (4 + 4 * rnd(i + 5)));
    c.stroke();
  }
  const colors = ["#ff8a1f", "#ffd93b", "#ff5470", "#f4f4ff", "#b78bff", "#ff8a1f", "#5ff0d0"];
  colors.forEach((color, i) => {
    const right = i % 2 === 0;
    const go = loop(t * (0.03 + 0.03 * rnd(i)) + rnd(i + 2)) * (W + 40) - 20;
    const [x, y, r, d] = [right ? go : W - go, 18 + 68 * rnd(i + 8) + 4 * Math.sin(t + i), 5 + 4 * rnd(i + 1), right ? 1 : -1];
    const tail = r * 0.45 * Math.sin(t * 9 + i);
    shape(c, color, [[x - d * r * 0.8, y], [x - d * r * 1.8, y - r * 0.7 + tail], [x - d * r * 1.8, y + r * 0.7 + tail]]);
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.58, 0, 0, TAU);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.55)";
    c.fillRect(x - 0.8, y - r * 0.5, 1.6, r);
    disc(c, x + d * r * 0.55, y - r * 0.12, 0.9, "#10131f");
  });
  c.lineWidth = 0.8;
  c.strokeStyle = "rgba(230,255,255,0.75)";
  for (let i = 0; i < 14; i++) {
    const up = loop(t * (0.1 + 0.08 * rnd(i)) + rnd(i + 3));
    c.beginPath();
    c.arc(38 + 118 * (i % 2) + 5 * Math.sin(t * 2 + i), 100 - up * 104, 1 + 1.8 * rnd(i + 6), 0, TAU);
    c.stroke();
  }
}

/** A fire between bricks. */
function fireplace(c: Ctx, t: number): void {
  fill(c, [[0, "#2a1310"], [1, "#3a1a12"]]);
  for (let row = 0; row < 11; row++) for (let i = -1; i < 10; i++) {
    c.fillStyle = `rgb(${84 + 26 * rnd(row * 13 + i)},${40 + 10 * rnd(row + i * 3)},32)`;
    c.fillRect(i * 21 + (row % 2) * 10, row * 10, 19.5, 8.6);
  }
  shape(c, "#0a0504", [[34, H], [34, 34], [48, 20], [144, 20], [158, 34], [158, H]]);
  const beat = 0.8 + 0.12 * Math.sin(t * 7) + 0.08 * Math.sin(t * 13.7);
  glow(c, 96, 84, 74, "255,110,25", 0.6 * beat);
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const up = loop(t * (0.7 + 0.5 * rnd(i)) + rnd(i + 5));
    const wide = (rnd(i + 11) - 0.5) * 78 * (1 - up * 0.75);
    glow(c, 96 + wide + 4 * Math.sin(t * 4 + i), 93 - up * (30 + 30 * rnd(i + 2)), 11 * (1 - up) + 3, up < 0.35 ? "255,170,50" : "235,70,15", 0.62 * (1 - up));
  }
  c.restore();
  for (const [x, y, a] of [[96, 96, 0.08], [84, 90, -0.2], [110, 89, 0.22]] as const) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = "#3b2013";
    c.fillRect(-30, -4, 60, 8);
    c.fillStyle = `rgba(255,120,30,${0.35 + 0.3 * Math.sin(t * 3 + x)})`;
    c.fillRect(-26, -4, 52, 1.4);
    c.restore();
  }
  for (let i = 0; i < 12; i++) {
    const up = loop(t * (0.25 + 0.2 * rnd(i)) + rnd(i + 1));
    c.fillStyle = `rgba(255,200,90,${1 - up})`;
    c.fillRect(70 + 52 * rnd(i + 4) + 7 * Math.sin(t * 2 + i), 86 - up * 64, 1.1, 1.1);
  }
}

/** A planet with a ring, and its moons. */
function planets(c: Ctx, t: number): void {
  fill(c, [[0, "#060418"], [0.6, "#1a0f3c"], [1, "#0a0820"]]);
  glow(c, 40, 30, 60, "190,70,190", 0.22);
  glow(c, 160, 84, 60, "50,120,220", 0.22);
  stars(c, t, 90, -0.01);
  const [x, y, r] = [104 + 8 * Math.sin(t * 0.05), 56, 23];
  const moon = (i: number, front: boolean) => {
    const a = t * (0.3 + 0.17 * i) + i * 2;
    if (Math.sin(a) > 0 === front) disc(c, x + Math.cos(a) * (50 + i * 16), y + Math.sin(a) * (9 + i * 5), 3.4 - i * 0.7, ["#e9e2d0", "#9fc3ff", "#ffb08a"][i]);
  };
  const ring = (from: number, to: number) => {
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = `rgba(${235 - i * 9},${205 - i * 8},165,${i === 3 ? 0.2 : 0.75})`;
      c.lineWidth = 1.7;
      c.beginPath();
      c.ellipse(x, y, 30 + i * 2.3, 7 + i * 0.6, -0.28, from, to);
      c.stroke();
    }
  };
  for (const i of [0, 1, 2]) moon(i, false);
  ring(Math.PI, TAU);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  ["#e8b36b", "#d99a55", "#f0c98a", "#c9854a", "#e3b173", "#d39355", "#efc58a"].forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(x - r, y - r + i * 6.8, r * 2, 7.2);
  });
  c.fillStyle = "rgba(180,80,45,0.8)";
  c.beginPath();
  c.ellipse(x - r + loop(t * 0.03) * r * 2.6 - 6, y + 8, 5.5, 2.6, 0, 0, TAU);
  c.fill();
  c.lineWidth = 16;
  c.strokeStyle = "rgba(8,4,24,0.55)";
  c.beginPath();
  c.arc(x - 9, y - 7, r + 12, -0.9, 2.2);
  c.stroke();
  c.restore();
  ring(0, Math.PI);
  for (const i of [0, 1, 2]) moon(i, true);
  const f = loop(t / 6.5) * 6;
  if (f < 1) {
    c.strokeStyle = `rgba(255,255,255,${1 - f})`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(20 + f * 60, 8 + f * 22);
    c.lineTo(8 + f * 60, 3.6 + f * 22);
    c.stroke();
  }
}

/** Each scene, and the colour of its light around the screen. */
const DRAW: Record<SceneName, { draw: (c: Ctx, t: number) => void; glow: string }> = {
  volcano: { draw: volcano, glow: "#ff5a1e" },
  desert: { draw: desert, glow: "#ffa850" },
  castle: { draw: castle, glow: "#5a78d8" },
  space_battle: { draw: spaceBattle, glow: "#4a78c8" },
  black_hole: { draw: blackHole, glow: "#ffa860" },
  landscape: { draw: landscape, glow: "#ff8a78" },
  aquarium: { draw: aquarium, glow: "#28b4e0" },
  fireplace: { draw: fireplace, glow: "#ff7a28" },
  planets: { draw: planets, glow: "#8a5ae0" },
};

export const sceneGlow = (name: SceneName): string => DRAW[name].glow;

/** Draws a scene as it is `t` seconds after its start. */
export function drawScene(c: Ctx, name: SceneName, t: number): void {
  c.save();
  DRAW[name].draw(c, t);
  c.restore();
}

/** The moving picture on one screen: a plane of 1 x 1 m, and its light on the wall. The viewer gives it its size. */
export class TvScene {
  readonly group = new Group();
  scenes: readonly SceneName[];
  private readonly id: string;
  private readonly ctx: Ctx;
  private readonly map: CanvasTexture;
  private readonly picture: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly light: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private drawn = true;

  constructor(id: string, scenes: readonly SceneName[], halo: Texture) {
    this.id = id;
    this.scenes = scenes;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext("2d")!;
    this.map = new CanvasTexture(canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.picture = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: this.map }));
    this.picture.renderOrder = 5;
    this.picture.onBeforeRender = () => (this.drawn = true);
    this.light = new Mesh(new PlaneGeometry(1.9, 2.1), new MeshBasicMaterial({ map: halo, transparent: true, opacity: LIGHT, depthWrite: false, blending: AdditiveBlending }));
    this.light.position.z = -0.003;
    this.light.renderOrder = 4;
    this.group.add(this.light, this.picture);
    this.paint(Date.now());
  }

  /** The next picture. False: nobody saw the last one, because the screen is not in the view. */
  step(now: number): boolean {
    if (!this.drawn) return false;
    this.paint(now);
    return true;
  }

  /** The floor of the screen fades in or out. */
  fade(opacity: number): void {
    this.picture.material.transparent = opacity < 0.999;
    this.picture.material.opacity = opacity;
    this.light.material.opacity = LIGHT * opacity;
    this.group.visible = opacity > 0.02;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.map.dispose();
    for (const mesh of [this.picture, this.light]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }

  private paint(now: number): void {
    const name = sceneAt(this.scenes, this.id, now);
    // an hour is enough before a scene starts again, and keeps the numbers small
    drawScene(this.ctx, name, (now % 3_600_000) / 1000);
    this.light.material.color.set(sceneGlow(name));
    this.map.needsUpdate = true;
    this.drawn = false;
  }
}
