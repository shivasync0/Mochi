import * as T from "three";
import { sides, tailNames } from "./skin.mjs";
import {
  stories,
  ease,
  pulse,
  penPhase,
  ink,
  gust,
  dip,
  invert,
  slip,
} from "../src/beats.ts";

// Animate the actual skeleton. The overlay never carries a copy of the pet.
export function story(b, id, t, plant) {
  const beat = (a, m, c) => pulse(t, a, m, c),
    ramp = (a, m) => ease(t, a, m);
  const weight = ramp(0, 0.44) * (1 - ramp(stories[id] - 0.55, stories[id]));
  const pen = id === "doodle",
    hide = id === "window_hide_seek",
    flying = id === "kite",
    rain = id === "rain_cloud",
    ride = id === "paper_plane",
    kung = id === "ninja";
  const trace = ink(penPhase(t)),
    draw = pen ? ramp(0.1, 0.76) * (1 - ramp(3.95, 4.38)) : 0;
  const jump = hide
    ? beat(0.32, 1.1, 1.59) + beat(2.48, 2.95, 3.69) + beat(4.46, 4.96, 6.04)
    : 0;
  const duck = hide ? beat(1.27, 2.03, 2.84) + beat(3.12, 3.94, 4.87) : 0;
  const sail = ride ? ramp(0.81, 1.57) * (1 - ramp(6.42, 7.28)) : 0;
  const dive = ride ? dip(t) : 0,
    yank = flying ? gust(t) : 0;
  const wind = flying ? ramp(0.4, 1.6) * (1 - ramp(6.5, 7.46)) : 0;
  const open = rain ? ramp(1, 1.7) * (1 - ramp(5.25, 6.05)) : 0;
  const wet = rain ? invert(t) : 0,
    shake = rain ? beat(5.46, 6.03, 6.95) * Math.sin(t * 24) : 0;
  const punch = kung ? beat(0.63, 0.98, 1.43) - beat(1.34, 1.62, 2.16) : 0;
  const kick = kung ? beat(2.17, 2.87, 3.67) : 0,
    skid = kung ? slip(t) : 0;
  const glance = kung ? beat(5.1, 5.47, 5.9) - beat(5.83, 6.15, 6.57) : 0;
  const wave = pen ? beat(4.91, 5.65, 6.51) : 0;
  const surprise = pen
    ? beat(4, 4.39, 5.06)
    : hide
      ? beat(4.3, 4.91, 5.8)
      : dive + yank + wet + skid;
  const load = ride
    ? beat(0.35, 0.73, 1.15) + beat(6.65, 7.08, 7.62)
    : kung
      ? beat(1.9, 2.25, 2.8)
      : 0;
  const sway = 0.025 * weight * Math.sin(t * 3.8);
  b.Hips.position.set(
    sway - 0.116 * kick + 0.09 * skid,
    0.91 -
      0.16 * load -
      0.195 * sail -
      0.32 * skid -
      0.13 * duck -
      0.06 * yank -
      0.065 * draw -
      0.05 * Math.abs(punch),
    -0.05 * sail,
  );
  b.Spine.rotation.set(
    0.12 * draw +
      0.14 * duck +
      0.18 * load +
      0.21 * dive +
      0.32 * skid -
      0.14 * surprise,
    0.24 * draw - 0.53 * punch + 0.19 * shake,
    0.15 * wind - 0.42 * yank + 0.16 * kick - 0.6 * skid + 0.11 * jump,
  );
  b.Chest.rotation.set(
    0.025 * Math.sin(t * 5) * weight,
    0.22 * shake - 0.17 * punch,
    0.13 * sail * Math.sin(t * 4.1) + 0.06 * draw,
  );
  b.Head.rotation.set(
    0.16 * draw -
      0.28 * wind +
      0.47 * dive -
      0.16 * open -
      0.18 * surprise +
      0.29 * beat(5.85, 6.23, 6.88) * Number(hide),
    draw * (0.28 + trace.x * 0.17) +
      0.36 * jump * Math.sin(t * 1.9) +
      0.55 * glance +
      0.23 * shake -
      0.28 * wave,
    0.08 * draw * Math.sin(t * 5) +
      0.15 * jump -
      0.21 * dive +
      0.24 * skid +
      0.12 * shake +
      0.17 * wave,
  );
  b.Jaw.rotation.x = 0.25 * surprise + 0.13 * wave;
  for (const [s, d] of sides) {
    const right = d === 1;
    const attack = Math.max(0, punch * d);
    const reel = wind * Math.sin(t * (t < 2 ? 6 : 4) + d);
    let up = 0.18 * weight,
      spread = 0.12 * weight,
      bend = 0.14 * weight;
    if (pen) {
      up += right
        ? draw * (0.94 + (trace.y - 0.52) * 4.38) + 1.7 * wave
        : 0.37 * surprise;
      spread += right
        ? draw * (0.64 + 2.45 * (trace.x - 0.54)) +
          wave * (0.98 + 0.32 * Math.sin(13 * t))
        : 0;
    }
    if (hide) {
      up += 1.2 * duck + 1.12 * jump;
      spread += 0.42 * jump;
      bend += 0.41 * duck;
    }
    if (flying) {
      up += wind * (right ? 1.16 : 0.7) + 0.21 * reel + 0.64 * yank;
      spread += right ? 0.53 * wind : 0.22 * wind;
      bend += 0.24 * wind;
    }
    if (rain) {
      up += right ? 1.43 * open + 0.27 * wet : 0.82 * wet;
      spread += right ? 0.31 * open : 0.56 * wet;
      spread += 0.46 * Math.abs(shake);
    }
    if (ride) {
      up += 0.74 * sail + 0.39 * dive;
      spread += sail * (1.24 + 0.17 * d * Math.sin(t * 4)) + 0.3 * dive;
    }
    if (kung) {
      up += weight * 0.53 + 0.95 * attack + 0.75 * skid;
      spread += 0.85 * kick + skid * (1 + 0.24 * d);
      bend += 0.75 * (weight - attack) - 0.37 * skid;
    }
    b["UpperArm_" + s].rotation.set(-up, 0, spread * d);
    b["LowerArm_" + s].rotation.x = -bend;
    b["Paw_" + s].rotation.z = d * (0.24 * up + 0.21 * reel + 0.09 * shake);
    b["Ear_" + s].rotation.z =
      d * (0.07 * weight * Math.sin(5 * t + d) - 0.32 * surprise + 0.17 * jump);
    // Keep planted feet locked. Release just the kicking leg or the seated pilot.
    const lift = right ? kick : 0;
    const ankle = new T.Vector3(
      0.41 * d + 0.25 * d * skid + 0.28 * lift,
      0.2 + 0.43 * lift + 0.11 * sail + 0.07 * skid,
      0.035 + 0.37 * lift + 0.36 * sail,
    );
    plant(b, s, ankle, -0.72 * lift - 0.42 * sail - 0.34 * skid);
  }
  b.Tail_01.position.y += 0.928 - b.Hips.position.y;
  tailNames.forEach((name, i) => {
    const a = t - i * 0.055;
    const carry = flying ? gust(a) : ride ? dip(a) : kung ? slip(a) : 0;
    b[name].rotation.set(
      0.047 * weight * Math.sin(a * 5),
      0.07 * weight * Math.sin(a * 4.2),
      0.055 * weight + 0.095 * carry + 0.03 * shake,
    );
  });
}
