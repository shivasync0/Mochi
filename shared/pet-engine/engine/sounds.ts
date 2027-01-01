// Play short variations of one original bubble pop. No audio is fetched until opt-in.
const cues = {
  pet: [1.19, 0.92],
  select: [1.32],
  start: [0.92],
  finish: [1, 1.24, 1.55],
  xp: [1.12, 1.47],
  streak: [0.85, 1.08, 1.35],
  reminder: [1.5, 1.5],
};
export type Cue = keyof typeof cues;
let enabled = false;
let generation = 0;
const playing = new Set<HTMLAudioElement>();
function silence() {
  generation++;
  for (const clip of playing) clip.pause();
  playing.clear();
}
export function setSound(on: boolean) {
  enabled = on;
  silence();
  if (on) sound("select");
}
export function sound(cue: Cue) {
  if (!enabled) return;
  silence();
  const id = generation;
  function pop(rate: number) {
    if (id !== generation) return;
    const clip = new Audio("/sounds/pop.wav");
    clip.preservesPitch = false;
    clip.playbackRate = rate;
    clip.volume = 0.32;
    playing.add(clip);
    clip.onended = () => playing.delete(clip);
    void clip.play().catch(() => playing.delete(clip));
  }
  cues[cue].forEach((rate, i) => {
    if (i) setTimeout(() => pop(rate), 140 * i);
    else pop(rate);
  });
}
