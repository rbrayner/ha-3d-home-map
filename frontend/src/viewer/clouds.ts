// The clouds of the sky: a thin, uneven layer at the top of the picture, never behind or below the house. More cover
// makes it larger and denser. The picture of the clouds is made one time for a cover and a color, then it only moves.

type RGB = [number, number, number];

export const CLOUD_W = 512;
export const CLOUD_H = 96;
/** The degrees of the sky that one picture covers. Three of them go around the house. */
export const CLOUD_SPAN = 120;

/** Cells of the coarsest noise, across and down. */
const CELLS_X = 5;
const CELLS_Y = 3.6;
const GRID = 256;

const LATTICE = (() => {
  let s = 7;
  return Float32Array.from({ length: GRID * GRID }, () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
})();

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Noise of 0 … 1 in five sizes. It repeats after `CELLS_X` across. */
function noise(x: number, y: number, row: number): number {
  let sum = 0;
  let weight = 0.5;
  let period = CELLS_X;
  for (let k = 0; k < 5; k++) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const a = smooth(x - x0);
    const b = smooth(y - y0);
    const at = (i: number, j: number) => LATTICE[((j + row + k * 37) % GRID) * GRID + (((i % period) + period) % period)];
    sum += weight * ((at(x0, y0) * (1 - a) + at(x0 + 1, y0) * a) * (1 - b) + (at(x0, y0 + 1) * (1 - a) + at(x0 + 1, y0 + 1) * a) * b);
    x *= 2;
    y *= 2;
    period *= 2;
    weight /= 2;
  }
  return sum;
}

/** How dense (0 … 1) and how light each point of the picture is, for a cover of 0 … 1. */
export function cloudField(cover: number): { density: Float32Array; shade: Float32Array } {
  const density = new Float32Array(CLOUD_W * CLOUD_H);
  const shade = new Float32Array(CLOUD_W * CLOUD_H);
  if (cover <= 0) return { density, shade };
  const least = 0.56 - 0.28 * clamp01(cover);
  for (let j = 0; j < CLOUD_H; j++) {
    const down = j / (CLOUD_H - 1);
    const fade = 1 - down;
    // the clouds are thick at the top, and have holes to their lower edge
    const from = least + 0.24 * down;
    for (let i = 0; i < CLOUD_W; i++) {
      const x = (i / CLOUD_W) * CELLS_X;
      const y = down * CELLS_Y;
      const n = noise(x + noise(x, y * 0.7, 90) * 1.2, y, 0);
      const at = j * CLOUD_W + i;
      density[at] = clamp01((n - from) / 0.3) * fade;
      shade[at] = 0.6 + 0.5 * noise(x, y * 1.4, 160);
    }
  }
  return { density, shade };
}

export class CloudLayer {
  private picture = document.createElement("canvas");
  private light = document.createElement("canvas");
  private key = "";

  private paint(cover: number, tone: RGB): void {
    const key = `${cover.toFixed(1)},${tone.map((c) => Math.round(c / 12)).join(",")}`;
    if (key === this.key) return;
    this.key = key;
    this.picture.width = CLOUD_W;
    this.picture.height = CLOUD_H;
    const ctx = this.picture.getContext("2d");
    if (!ctx) return;
    const image = ctx.createImageData(CLOUD_W, CLOUD_H);
    const { density, shade } = cloudField(Number(cover.toFixed(1)));
    density.forEach((d, i) => image.data.set([tone[0] * shade[i], tone[1] * shade[i], tone[2] * shade[i], 255 * d], i * 4));
    ctx.putImageData(image, 0, 0);
  }

  /**
   * Draws the clouds from the top of the picture down to `height`. `turn`: the degrees between the clouds and the middle
   * of the picture, which shows `across` degrees.
   */
  draw(ctx: CanvasRenderingContext2D, width: number, height: number, turn: number, across: number, cover: number, tone: RGB, alpha: number): void {
    this.paint(cover, tone);
    const tile = (CLOUD_SPAN / across) * width;
    const start = (((width / 2 + (turn / across) * width) % tile) + tile) % tile;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let x = start - tile; x < width; x += tile) ctx.drawImage(this.picture, x, 0, tile, height);
    ctx.restore();
  }

  /** The light of a lightning at [x, y]: the clouds near it are bright, and the air has a weak glow. */
  flash(ctx: CanvasRenderingContext2D, clouds: HTMLCanvasElement, x: number, y: number, radius: number, level: number): void {
    const size = Math.max(2, Math.round(radius * 2));
    if (this.light.width !== size) this.light.width = this.light.height = size;
    const own = this.light.getContext("2d");
    if (!own) return;
    const glow = (a: number) => {
      const g = own.createRadialGradient(radius, radius, 0, radius, radius, radius);
      g.addColorStop(0, `rgba(226,238,255,${a})`);
      g.addColorStop(0.45, `rgba(190,214,255,${a * 0.45})`);
      g.addColorStop(1, "rgba(170,200,255,0)");
      return g;
    };
    own.globalCompositeOperation = "source-over";
    own.clearRect(0, 0, size, size);
    own.drawImage(clouds, x - radius, y - radius, size, size, 0, 0, size, size);
    own.globalCompositeOperation = "source-in";
    own.fillStyle = glow(0.95 * level);
    own.fillRect(0, 0, size, size);
    own.globalCompositeOperation = "source-over";
    own.fillStyle = glow(0.16 * level);
    own.fillRect(0, 0, size, size);
    ctx.drawImage(this.light, x - radius, y - radius);
  }
}
