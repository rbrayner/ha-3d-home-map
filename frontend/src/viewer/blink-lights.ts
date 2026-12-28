// Small lights that blink with an outlet or a light of Home Assistant: the lights of the Christmas tree and the fairy
// lights. They are a group of their own: they change twice a second, and the floor is not built again for them.

import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, Points, PointsMaterial, type Texture } from "three";
import type { HassEntity } from "../types.ts";

export const LIGHT_COLORS = ["#ff2a2a", "#ffd23a", "#2aff5a", "#3a8cff"] as const;
export const BLINK_MS = 500;

export type Point = [number, number, number];

/** The `variant` of an item whose lights are all warm white, and their color. */
export const WARM = "warm";
export const WARM_WHITE = "#ffd48a";

const colorOf = (set: number, variant?: string | null) => (variant === WARM ? WARM_WHITE : LIGHT_COLORS[set % LIGHT_COLORS.length]);

/** Whether the lights are on: with the linked entity, or always with nothing linked. */
export function lightsOn(st: HassEntity | undefined, linked: boolean): boolean {
  return linked ? st?.state === "on" : true;
}

/** Small octahedra round the points, as one geometry. */
export function bulbs(points: Point[], r: number): BufferGeometry {
  const shape = new OctahedronGeometry(r).getAttribute("position").array;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap((p) => Array.from(shape, (value, k) => value + p[k % 3])), 3));
  return geometry;
}

/** `lights` has the places of the lights of each color, and `r` is the size of one. */
export class BlinkLights {
  readonly group = new Group();
  private readonly sets: { bulb: Mesh; halo: Points | null }[];
  private readonly redraw: () => void;
  private readonly blink: boolean;
  private timer: ReturnType<typeof setInterval> | undefined;
  private readonly resting: () => boolean;
  protected lit = false;
  private steady: boolean;
  private step = 0;

  /** `redraw` asks for a frame. Without `blink` (reduced motion), the lit lights are steady,
   * and also while the view is `resting`: a slow tablet that nobody touches draws nothing. */
  constructor(lights: Point[][], r: number, variant: string | null | undefined, halo: Texture | null, redraw: () => void, blink: boolean, resting: () => boolean = () => false) {
    this.redraw = redraw;
    this.blink = blink;
    this.resting = resting;
    this.steady = !blink;
    const meshes = lights.map((points, i) => new Mesh(bulbs(points, r), new MeshBasicMaterial({ color: colorOf(i, variant) })));
    for (const mesh of meshes) mesh.visible = false;
    this.group.add(...meshes);
    this.sets = meshes.map((bulb, i) => ({ bulb, halo: halo && this.halo(lights[i], colorOf(i, variant), r * 16, halo) }));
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

  protected paint(): void {
    this.sets.forEach(({ bulb, halo }, i) => {
      // a second set of a color is on while its first set is off
      const half = i + Math.floor(i / LIGHT_COLORS.length);
      const on = this.lit && (this.steady || (half + this.step) % 2 === 0);
      // a light that is off is not drawn: it would be a black point
      bulb.visible = on;
      if (halo) halo.visible = on;
    });
    this.redraw();
  }
}
