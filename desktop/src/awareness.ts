export const reactions = {
  movies: [
    "Movies",
    "Netflix, Prime Video and players",
    "Movie time? I'll go. Enjoy! 🍿",
  ],
  github: [
    "GitHub",
    "Browser or GitHub Desktop",
    "Push it! I believe in you.",
    "Commit message better than 'final-final-2', okay?",
  ],
  editors: [
    "Code editors",
    "VS Code, Cursor, JetBrains and more",
    "Let's build something. I'll keep quiet.",
  ],
  stack: [
    "Stack Overflow",
    "Questions and answers",
    "Ah, the ancient library of answers.",
  ],
  youtube: ["YouTube", "Browser videos", "One video, right? ...Right?"],
  calls: ["Meet & Zoom", "Hide quietly until the call window closes"],
  games: ["Games", "Recognized games only", "Good luck!"],
  study: ["Study", "Word, Google Docs and PDFs", "I'll study with you."],
  battery: [
    "Low battery",
    "Unplugged at 20% or less",
    "Charger! I'm fading, and so is your laptop.",
  ],
  night: [
    "Late night",
    "Once between 11 pm and 5 am",
    "Your code will still be broken tomorrow. Sleep.",
  ],
} as const;
export type Category = keyof typeof reactions;
export const keys = Object.keys(reactions) as Category[];
type AppKind = Exclude<Category, "battery" | "night">;
export type Signals = {
  current: AppKind | null;
  entered: boolean;
  background: AppKind | null;
  low: boolean;
};
export const emptySignals: Signals = {
  current: null,
  entered: false,
  background: null,
  low: false,
};
export type Options = {
  enabled: boolean;
  categories: Record<Category, boolean>;
  lines: Partial<Record<Category, string>>;
};
export function options(input?: Partial<Options>): Options {
  const config: Options = {
    enabled: input?.enabled === true,
    categories: {} as Options["categories"],
    lines: {},
  };
  for (const key of keys) {
    config.categories[key] = input?.categories?.[key] !== false;
    const text = input?.lines?.[key];
    if (typeof text === "string" && key !== "calls")
      config.lines[key] = text.slice(0, 960);
  }
  return config;
}
const storage = "mochi.context.1";
function load() {
  try {
    return options(JSON.parse(localStorage.getItem(storage) ?? "{}"));
  } catch {
    return options();
  }
}
export const awareness = load();
export function saveAwareness(change: Partial<Options>) {
  Object.assign(awareness, options({ ...awareness, ...change }));
  try {
    localStorage.setItem(storage, JSON.stringify(awareness));
  } catch {}
  window.dispatchEvent(new Event("mochi-awareness"));
}
export function permissions(config: Options) {
  return {
    apps:
      config.enabled &&
      keys.some(
        (key) => key !== "night" && key !== "battery" && config.categories[key],
      ),
    power: config.enabled && config.categories.battery,
  };
}
export function lines(config: Options, key: Category) {
  if (key === "calls") return [];
  const custom = config.lines[key]
    ?.split(/\r?\n/)
    .map((s) => Array.from(s.trim()).slice(0, 110).join(""))
    .filter(Boolean);
  return custom?.length ? custom : reactions[key].slice(2);
}

export type Response = { key: Category; text: string; demo?: boolean };
export function timeline() {
  const last = new Map<Category, number>();
  const previous = new Map<Category, string>();
  const previews = new Map<Category, string>();
  let discharged = false,
    night = false;
  function response(config: Options, key: Category, demo = false): Response {
    const choices = lines(config, key);
    const pool = demo ? previews : previous;
    const text = choices.length
      ? choices[(choices.indexOf(pool.get(key) ?? "") + 1) % choices.length]
      : "";
    if (text) pool.set(key, text);
    return { key, text, demo };
  }
  function sample(
    config: Options,
    signals: Signals,
    now: number,
    hour: number,
    blocked: boolean,
  ) {
    if (!config.enabled) {
      discharged = night = false;
      return;
    }
    const { current, entered, background, low } = signals;
    const active = (key: Category | null) =>
      key && config.categories[key] ? key : null;
    const late = hour >= 23 || hour < 5;
    const power = low && !discharged && active("battery");
    const bedtime = late && !night && active("night");
    if (!low) discharged = false;
    if (!late) night = false;
    const held = active(background);
    const key = held || (entered && active(current)) || power || bedtime;
    if (!key) return;
    const hide = key === "movies" || key === "games" || key === "calls";
    if (
      key === "calls" ||
      blocked ||
      (held && (!entered || key !== current)) ||
      now - (last.get(key) ?? -Infinity) < 600000
    ) {
      if (hide) return { key, text: "" };
      return;
    }
    if (key === "battery") discharged = true;
    if (key === "night") night = true;
    last.set(key, now);
    return response(config, key);
  }
  return { sample, response };
}
export const schedule = timeline();
