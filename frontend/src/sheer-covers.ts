// The card option `sheer_covers`: the covers of a thin fabric, which lets a part of the light in also when they are
// closed. viewer/window-light.ts uses it.

/** A cover -> the part of the light that its fabric lets in, above 0 and up to 1. */
export type SheerCovers = Record<string, number>;

/** The option as it is in the card. A wrong one gives an error that names it. */
export function sheerCovers(raw: SheerCovers | null | undefined): SheerCovers | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("sheer_covers must have a number for each cover");
  for (const [id, part] of Object.entries(raw)) {
    if (!id.startsWith("cover.")) throw new Error(`sheer_covers.${id} must be a cover`);
    if (typeof part !== "number" || !(part > 0 && part <= 1)) throw new Error(`sheer_covers.${id} must be a number above 0 and up to 1`);
  }
  return raw;
}
