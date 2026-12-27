// The moon over the house (../moon-path.ts): its way as a silver strand on the dome of the sun's arc, its rise and
// set, and a disc in its phase where it is now. Below the horizon the disc is faint, and under the house.

import { AdditiveBlending, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, NormalBlending, Sprite, SpriteMaterial } from "three";
import type { MoonNow, MoonPass } from "../moon-path.ts";
import { drawMoon } from "./sky.ts";
import { canvas, tagTexture, tubeGeometry, type V3 } from "./sun-fx.ts";

export interface MoonView {
  now: MoonNow;
  pass: MoonPass;
  /** South of the equator the lit side of the moon is the other one. */
  south: boolean;
  /** The name of the phase, and how much of the disc is lit. */
  label: string;
}

export interface MoonInput extends MoonView {
  /** A direction in the sky -> its place in the scene. */
  at: (azimuth: number, elevation: number, lift?: number) => V3;
  time: (t: number) => string;
  /** The size (metres) that the strand, the disc, and the labels scale with. */
  size: number;
  /** 0 to 1: clouds take some of it. */
  fade: number;
  /** A light look: solid colors, no glow. */
  light: boolean;
}

export class MoonFx {
  readonly group = new Group();

  set(m: MoonInput): void {
    this.clear();
    const up = m.now.elevation > 0;
    const strength = m.fade * (up ? 1 : 0.4);
    const blending = m.light ? NormalBlending : AdditiveBlending;
    const { points, rise, set } = m.pass;
    if (points.length > 1) {
      const color = new Color(m.light ? 0x5b6b94 : 0xb9c8f2);
      const strand = tubeGeometry(points.map((p) => m.at(p.azimuth, Math.max(0, p.elevation))), m.size * 0.07, points.map((p) => color.clone().multiplyScalar(p.t <= m.now.t || m.light ? 1 : 0.5)));
      const mesh = new Mesh(strand, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 * strength, blending, depthWrite: false }));
      mesh.renderOrder = 6;
      this.group.add(mesh);
    }
    for (const p of [rise, set]) {
      if (!p) continue;
      const text = `☾ ${p === rise ? "↑" : "↓"} ${m.time(p.t)}`;
      this.sprite(tagTexture(text, m.light, "moon"), m.size * 5.2, m.size * 1.7, m.at(p.azimuth, 0, m.size * 2.2), Math.max(0.6, strength), true);
    }
    const disc = this.sprite(moonTexture(m.now.phase, m.south), m.size * 6, m.size * 6, m.at(m.now.azimuth, m.now.elevation), up ? m.fade : 0.45 * m.fade, !up);
    disc.name = "moon";
    // near the horizon it is above the moon: below it are the times of the rise and the set
    const side = Math.abs(m.now.elevation) < 25 ? 1 : -1;
    const label = this.sprite(tagTexture(m.label, m.light, "moon", 640), m.size * 11.5, m.size * 1.87, m.at(m.now.azimuth, m.now.elevation, side * m.size * 3), Math.max(0.6, strength), true);
    label.name = "moon-phase";
  }

  clear(): void {
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      const { geometry, material } = o as Mesh<never, MeshBasicMaterial>;
      // three.js shares one geometry between all sprites
      if (!(o instanceof Sprite)) (geometry as { dispose(): void }).dispose();
      material.map?.dispose();
      material.dispose();
    }
  }

  /** `front`: also through the ground and the walls. */
  private sprite(map: CanvasTexture, width: number, height: number, at: V3, opacity: number, front: boolean): Sprite {
    const s = new Sprite(new SpriteMaterial({ map, transparent: true, opacity, depthWrite: false, depthTest: !front }));
    s.scale.set(width, height, 1);
    s.position.set(...at);
    s.renderOrder = 6;
    this.group.add(s);
    return s;
  }
}

function moonTexture(phase: number, south: boolean): CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  if (south) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }
  drawMoon(ctx, 128, 128, 32, phase, 1);
  return new CanvasTexture(c);
}
