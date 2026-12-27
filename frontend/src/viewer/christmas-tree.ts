// The Christmas tree: a furniture item whose lights blink with an outlet or a light of Home Assistant. The tree
// itself (treeShape) goes into the floor's geometry like the other furniture. The lights are a group of their own:
// they change twice a second, and the floor is not built again for them.

import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, Points, PointsMaterial, type Texture } from "three";
import type { HassEntity } from "../types.ts";

export const LIGHT_COLORS = ["#ff2a2a", "#ffd23a", "#2aff5a", "#3a8cff"] as const;
export const BLINK_MS = 500;
const BULB_OFF = "#1c3d2a";
const STAR_ON = "#ffe680";
const STAR_OFF = "#6b5a20";

/** The share of the height for the trunk, and for the star on top. */
const TRUNK = 0.1;
const STAR = 0.05;
const TIERS = 5;

type Point = [number, number, number];

/** The layers of branches from the ground up: heights, and radii as a share of half the width. */
export function treeTiers(h: number): { y0: number; y1: number; r0: number; r1: number }[] {
  const step = (h * (1 - TRUNK - STAR)) / TIERS;
  return Array.from({ length: TIERS }, (_, i) => {
    const y0 = h * TRUNK + i * step;
    const r0 = 0.92 * (1 - i / (TIERS + 0.4));
    return { y0, y1: Math.min(y0 + step * 1.45, h * (1 - STAR)), r0, r1: r0 * 0.25 };
  });
}

/** The branches as a mesh in fractions (16 bit) of the box of the tree, as the furniture builder takes it. */
export function treeShape(sides = 14): { v: Uint16Array; i: Uint16Array } {
  const v: number[] = [];
  const i: number[] = [];
  const point = (angle: number, r: number, y: number) => v.push(0.5 + (Math.cos(angle) * r) / 2, y, 0.5 + (Math.sin(angle) * r) / 2);
  for (const t of treeTiers(1)) {
    const first = v.length / 3;
    for (let k = 0; k < sides; k++) {
      const angle = (k / sides) * 2 * Math.PI;
      point(angle, t.r0, t.y0);
      point(angle, t.r1, t.y1);
    }
    point(0, 0, t.y0);
    point(0, 0, t.y1);
    const [bottom, top] = [first + sides * 2, first + sides * 2 + 1];
    for (let k = 0; k < sides; k++) {
      const [a, A] = [first + k * 2, first + k * 2 + 1];
      const [b, B] = [first + ((k + 1) % sides) * 2, first + ((k + 1) % sides) * 2 + 1];
      i.push(a, A, B, a, B, b, bottom, a, b, top, B, A);
    }
  }
  return { v: Uint16Array.from(v, (x) => Math.round(x * 65535)), i: Uint16Array.from(i) };
}

/** Where the bulbs hang, for each colour: rings round each layer of branches. */
export function treeLights(w: number, d: number, h: number): Point[][] {
  const sets: Point[][] = LIGHT_COLORS.map(() => []);
  let n = 0;
  for (const t of treeTiers(h)) {
    const count = Math.max(5, Math.round(t.r0 * 15));
    for (let k = 0; k < count; k++) {
      // three heights on each layer, just outside the branches
      const up = 0.04 + (k % 3) * 0.22;
      const r = Math.min(0.97, t.r0 + (t.r1 - t.r0) * up + 0.03);
      const angle = (k / count) * 2 * Math.PI + (t.y0 / h) * 5;
      sets[n++ % sets.length].push([(Math.cos(angle) * r * w) / 2, t.y0 + (t.y1 - t.y0) * up, (Math.sin(angle) * r * d) / 2]);
    }
  }
  return sets;
}

/** Whether the lights are on: with the linked entity, or always with nothing linked. */
export function treeLit(st: HassEntity | undefined, linked: boolean): boolean {
  return linked ? st?.state === "on" : true;
}

/** Small octahedra round the points, as one geometry. */
function bulbs(points: Point[], r: number): BufferGeometry {
  const shape = new OctahedronGeometry(r).getAttribute("position").array;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap((p) => Array.from(shape, (value, k) => value + p[k % 3])), 3));
  return geometry;
}

export class ChristmasTree {
  readonly group = new Group();
  private readonly sets: { bulb: MeshBasicMaterial; halo: Points | null }[];
  private readonly star = new MeshBasicMaterial({ color: STAR_OFF });
  private readonly redraw: () => void;
  private readonly blink: boolean;
  private timer: ReturnType<typeof setInterval> | undefined;
  private readonly resting: () => boolean;
  private lit = false;
  private steady: boolean;
  private step = 0;

  /** `redraw` asks for a frame. Without `blink` (reduced motion), a lit tree is steady,
   * and also while the view is `resting`: a slow tablet that nobody touches draws nothing. */
  constructor(size: { w: number; d: number; h: number }, halo: Texture | null, redraw: () => void, blink: boolean, resting: () => boolean = () => false) {
    this.redraw = redraw;
    this.blink = blink;
    this.resting = resting;
    this.steady = !blink;
    const lights = treeLights(size.w, size.d, size.h);
    const r = Math.min(size.w, size.d, size.h / 2) * 0.034;
    const materials = LIGHT_COLORS.map(() => new MeshBasicMaterial({ color: BULB_OFF }));
    materials.forEach((material, i) => this.group.add(new Mesh(bulbs(lights[i], r), material)));
    this.sets = materials.map((bulb, i) => ({ bulb, halo: halo && this.halo(lights[i], LIGHT_COLORS[i], r * 16, halo) }));
    this.group.add(new Mesh(bulbs([[0, size.h * (1 - STAR), 0]], size.h * STAR), this.star));
  }

  setLit(on: boolean): void {
    if (on === this.lit) return;
    this.lit = on;
    clearInterval(this.timer);
    this.timer = on && this.blink ? setInterval(() => this.next(), BLINK_MS) : undefined;
    this.paint();
  }

  dispose(): void {
    clearInterval(this.timer);
    this.group.removeFromParent();
    for (const part of this.group.children as (Mesh | Points)[]) {
      part.geometry.dispose();
      (part.material as MeshBasicMaterial | PointsMaterial).dispose();
    }
  }

  private halo(points: Point[], color: string, size: number, map: Texture): Points {
    const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points.flat(), 3));
    const halo = new Points(geometry, new PointsMaterial({ size, map, color, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    halo.visible = false;
    this.group.add(halo);
    return halo;
  }

  private next(): void {
    const rests = this.resting();
    if (rests && this.steady) return;
    this.steady = rests;
    this.step++;
    this.paint();
  }

  private paint(): void {
    this.sets.forEach(({ bulb, halo }, i) => {
      const on = this.lit && (this.steady || (i + this.step) % 2 === 0);
      bulb.color.set(on ? LIGHT_COLORS[i] : BULB_OFF);
      if (halo) halo.visible = on;
    });
    this.star.color.set(this.lit ? STAR_ON : STAR_OFF);
    this.redraw();
  }
}
