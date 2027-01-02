// The desktop keeps time locally. Nothing here needs input contents or a history of cursor positions.
export const minute = 60_000;
export const levels = ["Calm", "Normal", "Playful"];
export const reminders = [
  "Drink water. You're mostly water, and you're running low.",
  "Hydration check! Even my tail is thirsty.",
  "Your chair misses being alone. Stand up and stretch.",
  "Blink! Your eyes filed a complaint.",
  "Sip now, debug later.",
  "Posture check. You're turning into a shrimp.",
  "Look out of a window. It has great graphics.",
];
export const complaints = [
  "LEAVE MEEE!",
  "I am not a milkshake!",
  "Put me down, I have rights!",
  "My noodles are scrambled!",
  "ERROR 404: balance not found.",
  "Arre bas karo! Chakkar aa raha hai!",
  "Okay, that's it. I'm telling your keyboard.",
];
export type Options = {
  activity: number;
  interval: number;
  remindersEnabled: boolean;
  bigAnimations: boolean;
  volume: number;
  muted: boolean;
  sharing: boolean;
};
export function options(raw: Partial<Options> = {}): Options {
  return {
    activity: [0, 1, 2].includes(raw.activity!) ? raw.activity! : 1,
    // Older installs used zero as the Off option.
    remindersEnabled: raw.interval !== 0 && raw.remindersEnabled !== false,
    bigAnimations: raw.bigAnimations !== false,
    interval: [10, 15, 20, 30, 45, 60, 90].includes(raw.interval!)
      ? raw.interval!
      : 30,
    volume: Number.isFinite(raw.volume)
      ? Math.min(100, Math.max(0, raw.volume!))
      : 32,
    muted: raw.muted !== false,
    sharing: raw.sharing === true,
  };
}
export function intervalMs(activity: number, random = Math.random) {
  const min = [16, 10, 8][activity],
    max = [20, 20, 13][activity];
  return Math.round(1000 * (min + random() * (max - min)));
}
export const signatures = [
  "pillow_fort",
  "balloon_leaf",
  "chai_stall",
  "doodle",
  "window_hide_seek",
  "kite",
  "rain_cloud",
  "paper_plane",
  "ninja",
] as const;
export const extraFaces = [
  "Giggling",
  "Shy",
  "Dizzy",
  "Mischievous",
  "Amazed",
  "Sulky",
  "Proud",
] as const;
export const small = [
  "sniff",
  "survey",
  "walk",
  "happy",
  "jump",
  "Giggling",
  "Shy",
  "Mischievous",
  "Amazed",
  "Proud",
];
export const big = [
  "chase",
  "peek",
  "dizzy",
  "sneeze",
  "dance",
  "climb",
  "perch",
  "juggle",
  "catch_leaf",
];
export const rests = ["sleep", "belly_up", "tail_hug", "sitting_nap"];
const largeActions = new Set<string>([...signatures, ...big, "jump", "shake"]);
export function actionEnabled(id: string, config: Options) {
  if (id === "reminder") return config.remindersEnabled;
  return config.bigAnimations || !largeActions.has(id);
}
export function variety(random = Math.random) {
  const recent: string[] = [];
  function remember(value: string) {
    recent.unshift(value);
    recent.length = Math.min(recent.length, 4);
    return value;
  }
  return {
    remember,
    pick(pool: readonly string[]) {
      if (!pool.length) return;
      let candidates = pool.filter((a) => !recent.includes(a));
      // When the eligible pool shrinks, choose the least recently used alternative.
      if (!candidates.length)
        candidates = [...pool]
          .sort((a, b) => recent.indexOf(b) - recent.indexOf(a))
          .slice(0, 1);
      if (candidates[0] === recent[0] && candidates.length === 1) return;
      return remember(candidates[Math.floor(random() * candidates.length)]);
    },
  };
}

export function agenda(random = Math.random) {
  const history = variety(random),
    rare = variety(random);
  let eligible = 0,
    next = (30 + random() * 20) * minute;
  return {
    advance(ms: number) {
      eligible += ms;
    },
    choose(level: number, onBreak: boolean, allowed: (id: string) => boolean) {
      if (eligible >= next || (onBreak && eligible >= next - 5 * minute)) {
        const surprise = rare.pick(signatures.filter(allowed));
        if (surprise) {
          next = eligible + (35 + random() * 15) * minute;
          return history.remember(surprise);
        }
      }
      const exciting =
        random() < (onBreak ? [0.22, 0.42, 0.58] : [0.035, 0.105, 0.18])[level];
      const picks = exciting ? big.filter(allowed) : [];
      return history.pick(picks) ?? history.pick(small.filter(allowed));
    },
    remember: history.remember,
  };
}

export function breakClock(last = -1, remember = (_index: number) => {}) {
  let previous: number | undefined,
    elapsed = 0,
    snooze = 0,
    until = 0,
    index =
      Number.isInteger(last) && last >= 0 && last < reminders.length
        ? last
        : -1;
  function nextLine() {
    index = (index + 1) % reminders.length;
    remember(index);
    return reminders[index];
  }
  function answer(later = false) {
    elapsed = 0;
    until = 0;
    snooze = later ? 5 * minute : 0;
  }
  return {
    answer,
    nextLine,
    tick(now: number, idle: number, minutes: number, hold: boolean) {
      const delta = previous === undefined ? 0 : Math.max(0, now - previous);
      previous = now;
      if (!minutes || delta >= 5 * minute || idle >= 5 * minute) {
        answer();
        return null;
      }
      if (until && now >= until) {
        answer();
        return null;
      }
      // Count active periods only. Ignore stalled polls, suspend and idle time.
      if (!until && idle < 60_000 && delta <= 10_000) elapsed += delta;
      if (hold) {
        if (until) {
          until = 0;
          elapsed = snooze || minutes * minute;
        }
        return null;
      }
      if (!until && idle < 60_000 && elapsed >= (snooze || minutes * minute)) {
        until = now + 10000;
        nextLine();
      }
      return until ? reminders[index] : null;
    },
  };
}

export function shakeDetector() {
  let x = 0,
    y = 0,
    axis = 0,
    turns = 0,
    stamp = 0,
    began = 0,
    cool = 0;
  function reset(px: number, py: number, t: number) {
    x = px;
    y = py;
    axis = turns = 0;
    stamp = began = t;
  }
  return {
    reset,
    move(px: number, py: number, t: number) {
      const dx = px - x,
        dy = py - y;
      if (t < cool || t - stamp > 235) {
        reset(px, py, t);
        return false;
      }
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(delta) < 30) return false;
      const direction =
        Math.sign(delta) * (Math.abs(dx) > Math.abs(dy) ? 1 : 2);
      if (direction === -axis) turns++;
      else if (direction !== axis) {
        turns = 0;
        began = stamp;
      }
      x = px;
      y = py;
      axis = direction;
      stamp = t;
      if (turns < 3) return false;
      // Four slow, deliberate direction changes are ordinary positioning.
      if (t - began > 680) {
        reset(px, py, t);
        return false;
      }
      reset(px, py, t);
      cool = t + 420;
      return true;
    },
  };
}
export function temper(random = Math.random) {
  let bag: string[] = [],
    previous = "";
  function nextLine() {
    if (!bag.length) bag = [...complaints];
    let pick = Math.floor(random() * bag.length);
    if (bag[pick] === previous) pick = (pick + 1) % bag.length;
    previous = bag.splice(pick, 1)[0];
    return previous;
  }
  let count = 0,
    last = -Infinity;
  return {
    shake(t: number) {
      if (t - last > 30_000) count = 0;
      last = t;
      count++;
      return {
        level: Math.min(count, 3),
        line: count === 1 ? "Hee hee!" : nextLine(),
      };
    },
    forgive() {
      count = 0;
    },
  };
}
