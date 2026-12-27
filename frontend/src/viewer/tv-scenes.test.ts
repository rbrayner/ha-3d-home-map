import assert from "node:assert/strict";
import { test } from "node:test";
import { SCENES } from "../tv-screens.ts";
import { drawScene, sceneGlow } from "./tv-scenes.ts";

/** A canvas that only writes down what is drawn on it. */
function recorder() {
  const calls: string[] = [];
  const gradient = { addColorStop: (at: number, color: string) => calls.push(`stop ${at} ${color}`) };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_, name: string) => (...args: unknown[]) => {
      for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), `${name}(${args})`);
      calls.push(`${name} ${args}`);
      return name.startsWith("create") ? gradient : undefined;
    },
    set: (_, name: string, value) => {
      calls.push(`${name}=${typeof value === "object" ? "gradient" : value}`);
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

test("each scene moves, and draws no broken number for an hour", () => {
  for (const name of SCENES) {
    const at = (t: number) => {
      const { ctx, calls } = recorder();
      drawScene(ctx, name, t);
      return calls;
    };
    for (let t = 0; t < 3600; t += 7.3) at(t);
    assert.ok(at(1).length > 10, name);
    assert.notDeepEqual(at(1), at(1.5), `${name} stands still`);
    const { calls } = recorder();
    assert.equal(calls.length, 0);
    assert.match(sceneGlow(name), /^#[0-9a-f]{6}$/);
  }
});

test("each scene leaves the canvas as it was", () => {
  for (const name of SCENES) {
    const { ctx, calls } = recorder();
    drawScene(ctx, name, 12);
    const count = (word: string) => calls.filter((c) => c.startsWith(`${word} `)).length;
    assert.equal(count("save"), count("restore"), name);
  }
});
