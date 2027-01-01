import type { Moment } from "../generated/engine/personality";

export const minute = 60000;
export function session(start: number, now: number) {
  const elapsed = now - start;
  if (elapsed >= 30 * minute) return null;
  const working = elapsed < 25 * minute;
  const seconds = Math.ceil(((working ? 25 : 30) * minute - elapsed) / 1000);
  return {
    working,
    text:
      (working ? "Focus " : "Break ") +
      Math.floor(seconds / 60) +
      ":" +
      String(seconds % 60).padStart(2, "0"),
  };
}
export type Activity =
  | "walk"
  | "chase"
  | "peek"
  | Extract<Moment, "sniff" | "survey" | "dizzy" | "sneeze">;
export function pick(
  last: string,
  play: boolean,
  tail: boolean,
  random = Math.random,
) {
  const choices: Activity[] = play
    ? ["chase", "peek", "sneeze"]
    : ["walk", "walk", "sniff", "survey"];
  if (play && tail) choices.push("dizzy");
  const pool = choices.filter((a) => a !== last);
  return pool[Math.floor(random() * pool.length)];
}

// A stroke needs repeated nearby movement, not a single fly-by.
export function touch() {
  let pokes = 0,
    last = -Infinity,
    stroke = 0,
    hover = -Infinity;
  return {
    poke(t: number) {
      pokes = t - last < 620 ? pokes + 1 : 1;
      last = t;
      if (pokes >= 3) {
        pokes = 0;
        return true;
      }
      return false;
    },
    rub(t: number, distance: number) {
      if (t - hover > 320) stroke = 0;
      hover = t;
      stroke += Math.min(distance, 16);
      if (stroke < 155) return false;
      stroke = 0;
      return true;
    },
  };
}
