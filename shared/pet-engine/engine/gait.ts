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
  const duration = distance / speed + ramp;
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
