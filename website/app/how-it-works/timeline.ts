// Fractions of the demo's running time, independent of display refresh rate.
export const duration = { download: 6, choose: 5, focus: 8, level: 5 } as const;
export type Step = keyof typeof duration;
export function between(p: number, from: number, to: number) {
  return Math.max(0, Math.min(1, (p - from) / (to - from)));
}
export function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
export function frame(step: Step, p: number) {
  const complete = { download: 0.82, choose: 0.62, focus: 0.8, level: 0.62 }[
    step
  ];
  const progress = between(p, step === "choose" ? 0 : 0.23, complete);
  const done = progress === 1;
  const action = done
    ? "happy"
    : step === "focus" && progress > 0
      ? "sit"
      : "idle";
  return {
    progress,
    done,
    action,
    time: clock(done ? 300 : Math.ceil((1 - progress) * 1500)),
    xp: 70 + Math.floor(30 * progress),
  } as const;
}
