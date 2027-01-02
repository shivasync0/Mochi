import { big, extraFaces, rests, signatures } from "./living.ts";

// Keep the public menu and the development rehearsal in sync.
export const storyNames: Record<(typeof signatures)[number], string> = {
  pillow_fort: "Pillow fort",
  balloon_leaf: "Balloon & leaf",
  chai_stall: "Chai stall",
  doodle: "Doodle",
  window_hide_seek: "Hide & seek",
  kite: "Kite",
  rain_cloud: "Rain cloud",
  paper_plane: "Paper plane",
  ninja: "Ninja",
};
export const categories = {
  Moments: [...signatures],
  Moves: [...big, "walk", "sniff", "survey", "jump", "picked_up", "idle"],
  Faces: [...extraFaces, "happy", "sad"],
  Rest: [...rests, "sit", "wake", "reminder"],
};
export const rehearsal = [...Object.values(categories).flat(), "shake"];
const labels: Record<string, string> = {
  ...storyNames,
  dizzy: "Tail chase",
  peek: "Peek out",
  chase: "Chase cursor",
  catch_leaf: "Catch a leaf",
  survey: "Look around",
  sleep: "Curl up",
  sitting_nap: "Sitting nap",
  tail_hug: "Tail hug",
  belly_up: "Belly up",
  wake: "Sleep & wake",
  picked_up: "Picked up",
  reminder: "Break reminder",
  perch: "Window perch",
  climb: "Climb & slip",
};
export function actionLabel(id: string) {
  return labels[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}
