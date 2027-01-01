// One stride is the distance between contacts of the same paw.
// Touchdown order: left hind, left fore, right hind, right fore.
export function pawPath(
  u: number,
  side: number,
  fore: boolean,
  stride: number,
  clearance: number,
  stance = 0.6,
) {
  const phase = (u + (side > 0 ? 0.5 : 0) + (fore ? 0.75 : 0)) % 1;
  const swing = Math.max(0, (phase - stance) / (1 - stance));
  const arc = Math.sin(Math.PI * swing) ** 2;
  const z = stride * (stance / 2 - phase + swing * swing * (3 - 2 * swing));
  return {
    phase,
    z,
    y: clearance * arc * (1 + 0.19 * Math.sin(2 * Math.PI * swing)),
    pitch: 0.38 * Math.sin(2 * Math.PI * swing) * Math.sqrt(arc),
  };
}

// Integral of a smooth acceleration, cruise and mirrored braking ramp.
// Sampling absolute distance keeps the last step exact across uneven frames.
export function travel(distance: number, speed: number) {
  const ramp = Math.min(0.48, distance / speed);
  const duration = travelTime(distance, speed);
  const start = (t: number) => {
    const u = t / ramp;
    return speed * ramp * u * u * u * (1 - 0.5 * u);
  };
  return (time: number) => {
    if (time <= 0) return 0;
    if (time >= duration) return distance;
    if (time < ramp) return start(time);
    if (time > duration - ramp) return distance - start(duration - time);
    return speed * (time - 0.5 * ramp);
  };
}

function travelTime(distance: number, speed: number) {
  return distance / speed + Math.min(0.48, distance / speed);
}

// Stop just after touchdown while three paws support the weight, keeping
// the continuous stride clock intact for the second half of the walk.
export function stroll(
  distance: number,
  speed: number,
  stride: number,
  pause: number,
) {
  const half = stride * 0.5;
  const split = (Math.floor(distance / (2 * half)) + 0.1) * half;
  if (!pause || split <= half || distance - split < half) {
    return { at: travel(distance, speed), pauseAt: Infinity };
  }
  const pauseAt = travelTime(split, speed);
  const first = travel(split, speed),
    last = travel(distance - split, speed);
  return {
    pauseAt,
    at: (t: number) =>
      t < pauseAt ? first(t) : split + last(t - pauseAt - pause),
  };
}

// Give the eyes a lead, load the opposite side, then release into the turn.
export function turnPrep(t: number, direction: number) {
  const load = Math.sin(Math.PI * Math.max(0, Math.min(1, t / 0.36))) ** 2;
  return {
    load: direction * load,
    turn: t >= 0.19,
    gaze: direction * Math.max(0, Math.min(1, (0.55 - t) / 0.35)),
  };
}
export function impact(speed: number) {
  return 1.15 + Math.min(1, Math.abs(speed) / 1100) * 2.06;
}
