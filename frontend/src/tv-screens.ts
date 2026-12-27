// The card option `tv_screens`: what a lit TV shows in place of its plain light. The scenes
// are drawn in viewer/tv-scenes.ts.

/** Drawings of our own, in the mood of well-known films. No picture, name, or figure of a film is in them. */
const FILMS = ["volcano", "desert", "castle", "space_battle", "black_hole"] as const;
export const SCENES = [...FILMS, "landscape", "aquarium", "fireplace", "planets"] as const;
export type SceneName = (typeof SCENES)[number];

type Choice = SceneName | "films" | "random" | "glow";
/** One choice for all screens, or a media player -> its choice. */
export type TvScreens = Choice | Record<string, Choice>;

const CHOICES: ReadonlyMap<string, readonly SceneName[] | null> = new Map([
  ["glow", null],
  ["random", SCENES],
  ["films", FILMS],
  ...SCENES.map((name) => [name, [name]] as [string, readonly SceneName[]]),
]);

/** How long a scene stays before the next one. */
const SCENE_MS = 60_000;

/** The option as it is in the card. A wrong one gives an error that names it. */
export function tvScreens(raw: unknown): TvScreens | null {
  if (raw === undefined || raw === null) return null;
  const check = (name: string, value: unknown) => {
    if (typeof value !== "string" || !CHOICES.has(value)) throw new Error(`${name}: ${String(value)} must be one of ${[...CHOICES.keys()].join(", ")}`);
  };
  if (typeof raw !== "object" || Array.isArray(raw)) check("tv_screens", raw);
  else
    for (const [id, value] of Object.entries(raw)) {
      if (!id.startsWith("media_player.")) throw new Error(`tv_screens.${id} must be a media player`);
      check(`tv_screens.${id}`, value);
    }
  return raw as TvScreens;
}

/** The scenes of a screen. Null: its plain light. */
export function tvScenes(option: TvScreens | null | undefined, id: string): readonly SceneName[] | null {
  const choice = typeof option === "string" ? option : option?.[id];
  return (choice && CHOICES.get(choice)) || null;
}

/** A number that looks like chance, always the same for the same text. */
function chance(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** The scene of this moment: all of them in an order by chance, then all again in another order. */
export function sceneAt(scenes: readonly SceneName[], id: string, ms: number): SceneName {
  const slot = Math.floor(ms / SCENE_MS);
  const round = Math.floor(slot / scenes.length);
  const order = (n: number) => [...scenes].sort((a, b) => chance(`${id}${n}${a}`) - chance(`${id}${n}${b}`));
  const now = order(round);
  // not the same scene at the end of a round and at the start of the next one
  if (now.length > 1 && now[0] === lastOf(order(round - 1), order(round - 2))) now.push(now.shift()!);
  return now[slot - round * scenes.length];
}

/** The last scene of a round, which can be its first one that went to the end. */
const lastOf = (round: SceneName[], before: SceneName[]): SceneName => (round.length > 1 && round[0] === before[before.length - 1] ? round[0] : round[round.length - 1]);
