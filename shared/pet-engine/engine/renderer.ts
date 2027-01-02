import { reactions, tapMotion, type Take } from "./reactions.ts";
import { disposition } from "./disposition.ts";
import { faceRig, moodFor, moods, type Mood } from "./face.ts";
import { stroll, turnPrep, impact } from "./gait.ts";
import { expression, duration, type Moment } from "./personality.ts";
import { Spring, posePreview, type Action } from "./motion.ts";
import * as T from "three";

export interface Companion {
  stop?(): void;
  stride?: number;
  cycle?: number;
  follow?: (
    t: number,
    dt: number,
    x: number,
    y: number,
    action: Action,
    force: number,
    load?: number,
  ) => void;
  play?(name: string, offset?: number): void;
  clipDuration?(name: string): number;
  root: T.Group;
  update(seconds: number, wallDelta?: number, fatigue?: number): void;
}

export function mountScene(canvas: HTMLCanvasElement, gallery = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.set(0.432, 2.45, 10);
  camera.lookAt(0.432, 1.54, 0);
  let desiredHeight: number | undefined,
    standingHeight = 3.2;
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const h = (gallery ? 2.36 : 1.98) * Math.max(1, 1 / aspect);
    camera.top = h;
    camera.bottom = -h;
    camera.left = -h * aspect;
    camera.right = h * aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      desiredHeight
        ? window.devicePixelRatio
        : Math.min(2, Math.max(1.25, window.devicePixelRatio)),
    );
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }
  if (gallery) camera.position.y += 0.31;
  resize();
  window.addEventListener("resize", resize);
  function light(
    color: number,
    intensity: number,
    x: number,
    y: number,
    z: number,
  ) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  scene.add(new T.HemisphereLight(0xfff5ee, 0xffc3ae, 1.05));
  light(0xffe4c6, 2.05, -4, 6, 4);
  light(0xb3dfff, 0.85, 4, 2, 3);
  light(0xffd399, 3.5, 2, 3, -4);

  // A soft footprint avoids a shadow-map pass on every idle frame.
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const r2 =
      (((i % size) - 64) ** 2 + (Math.floor(i / size) - 64) ** 2) / 4096;
    pixels.set(
      [255, 255, 255, Math.round(155 * Math.max(0, 1 - r2) ** 3)],
      4 * i,
    );
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.5, 0.49),
    new T.MeshBasicMaterial({
      map: texture,
      color: 0x210f1b,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0.24, 0.012, 0);
  let pet: Companion | undefined;
  const pivot = new T.Group();
  scene.add(shadow, pivot);
  let yaw = 0,
    lookX = 0,
    lookY = 0,
    jump = -1;
  let move = 0,
    turn = 0,
    tilt = 0;
  let action: Action = "idle",
    started = 0,
    clock = 0,
    step = 0;
  let preview: ReturnType<typeof posePreview> | undefined;
  let face: ReturnType<typeof faceRig>;
  let demo: { mood: Mood; until: number } | undefined;
  let nextMood = 0;
  let layer: ReturnType<typeof expression> | undefined;
  let takes = reactions(),
    tap: Take = 1;
  let pending: { at: number; respond: () => void } | undefined;
  let moment:
    | { name: Moment; since: number; side: number; take: Take; rate: number }
    | undefined;
  function schedule(respond: () => void) {
    if (!pet) return;
    const lag = Math.max(0, Math.min(0.1, (performance.now() - last) / 1000));
    pending = { at: elapsed + lag + takes.latency(), respond };
  }
  let walking: {
    direction: number;
    since: number;
    progress?: ReturnType<typeof stroll>;
    speed: number;
    pause?: "sniff" | "survey";
    take?: Take;
    distance: number;
    done: () => void;
    previous: number;
    advance: (dx: number) => void;
  } | null = null;
  let nature = disposition();
  let framing = 0;
  let carrying = false,
    airborne = false,
    altitude = 0,
    vy = 0;
  const swingSpring = new Spring(66, 7),
    landing = new Spring(195, 18);
  let extra = "";
  function play(name: Action) {
    extra = "";
    if (!pet) return;
    pending = undefined;
    if (name !== "walk") walking = null;
    moment = undefined;
    demo = undefined;
    action = name;
    started = elapsed;
    step = 0;
    pet.play?.(name);
    if (name !== "picked_up") {
      carrying = false;
      airborne = false;
      altitude = 0;
    }
  }
  function perform(name: Moment, side = 1, onStart?: () => void) {
    schedule(() => {
      play(
        name === "dizzy"
          ? "walk"
          : name === "pout"
            ? "sad"
            : name === "doze"
              ? "sit"
              : "idle",
      );
      nature.event(name);
      const take = takes.take(name);
      moment = {
        name,
        since: elapsed,
        side,
        take,
        rate: [0.935, 1, 1.086][take],
      };
      jump = -1;
      onStart?.();
    });
  }
  function land(speed = 780) {
    play("idle");
    landing.v = -impact(speed);
    swingSpring.v *= 0.38;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  let timeout = 0,
    frame = 0,
    elapsed = 0,
    last = performance.now();
  let visible = true;
  let afterPaint: (() => void) | undefined;
  function draw(now: number) {
    if (!visible || document.hidden || !pet) return;
    if (desiredHeight && renderer.getPixelRatio() !== window.devicePixelRatio)
      resize();
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    elapsed += dt;
    last = now;
    if (airborne) {
      vy -= 10 * dt;
      altitude += vy * dt;
      if (altitude <= 0) land(vy * 185);
    }
    if (pending && elapsed >= pending.at) {
      const next = pending;
      pending = undefined;
      next.respond();
    }
    const momentTime = moment ? (elapsed - moment.since) * moment.rate : 0;
    if (moment && momentTime >= duration[moment.name]) {
      if (moment.name === "doze") play("sit");
      else play("idle");
    }
    // Turn first, then start stride and displacement together.
    const prep =
      walking && action !== "walk"
        ? turnPrep(elapsed - walking.since, walking.direction)
        : undefined;
    const target = prep && !prep.turn ? turn : yaw;
    turn += (target - turn) * (1 - Math.exp(-dt * 10));
    if (prep?.turn && Math.abs(turn - target) < 0.008) play("walk");
    const time = elapsed - started;
    const available =
      !!desiredHeight &&
      !demo &&
      !extra &&
      !moment &&
      !walking &&
      action === "idle" &&
      time > 4 &&
      elapsed - jump > 3;
    const yawning = nature.tick(dt, action, available);
    const delight = available && !yawning ? nature.delight : 0;
    const bounce =
      delight *
      Math.pow(
        0.5 + 0.5 * Math.sin(elapsed * 4.45 + 0.48 * Math.sin(elapsed * 1.39)),
        3,
      );
    // The ringed tail extends well behind the bind-pose bounds. Reframe
    // during anticipation only, before computing on-screen stride length.
    const sideOn = pet.follow && (action === "walk" || action === "sleep");
    framing = T.MathUtils.clamp(framing + (sideOn ? 1 : -1) * 4 * dt, 0, 1);
    const margin = T.MathUtils.smoothstep(framing, 0, 1);
    const size =
      desiredHeight && canvas.clientHeight
        ? (desiredHeight * (2 * camera.top)) /
          (standingHeight * canvas.clientHeight)
        : 1;
    const fit = size * (1 - 0.074 * margin);
    const stride =
      ((pet.stride ?? 0.6) * pet.root.scale.x * fit * canvas.clientHeight) /
      (2 * camera.top);
    let delta = dt;
    const trip = action === "walk" ? walking : null;
    let resting: "sniff" | "survey" | undefined;
    let restTime = 0;
    if (trip) {
      // Hold the first contact during the posture change. Both ground
      // travel and the mixer then advance from the exact same displacement.
      if (framing === 1 || !pet.follow) {
        trip.progress ??= stroll(
          trip.distance,
          trip.speed,
          stride,
          trip.pause ? duration[trip.pause] : 0,
        );
      }
      const distance = trip.progress?.at(time - 0.25) ?? 0;
      restTime = time - 0.25 - (trip.progress?.pauseAt ?? Infinity);
      if (trip.pause && restTime >= 0 && restTime < duration[trip.pause]) {
        resting = trip.pause;
        trip.take ??= takes.take(resting);
      }
      const dx = distance - trip.previous;
      trip.previous = distance;
      delta = (dx * (pet.cycle ?? 1.2)) / stride;
      if (dx) trip.advance(dx * trip.direction);
    } else if (moment?.name === "dizzy") delta = dt * (time < 2.6 ? 2 : 0.42);
    clock += delta;
    step += delta;
    pet.update(pet.follow ? clock : elapsed, dt, nature.fatigue);
    const lean = swingSpring.tick(0, dt);
    const squash = landing.tick(0, dt);
    const brace =
      prep?.load ??
      (action === "jump"
        ? Math.sin(Math.PI * Math.min(time / 0.42, 1)) ** 2 * 0.59
        : 0);
    const gaze = prep ? prep.gaze : trip ? -trip.direction * 0.85 : lookX;
    const tracking = action === "walk" || action === "sleep" ? 0 : 1;
    if (pet.follow)
      pet.follow(
        clock,
        dt,
        trip ? gaze : gaze * tracking,
        lookY * tracking,
        action,
        lean + squash,
        brace,
      );
    else
      preview?.(
        action,
        step,
        elapsed,
        dt,
        gaze * tracking,
        lookY * tracking,
        time,
        brace,
        bounce,
        yawning,
      );
    const gesture = moment
      ? layer?.apply(moment.name, momentTime, moment.side, false, moment.take)
      : resting
        ? layer?.apply(resting, restTime, trip!.direction, true, trip!.take)
        : undefined;
    if (demo && elapsed >= demo.until) demo = undefined;
    const mood =
      (yawning ? "Sleepy" : demo?.mood) ??
      moodFor(
        action,
        moment ? momentTime : resting ? restTime : time,
        moment?.name ?? resting,
      );
    const feeling = face?.apply(
      mood,
      dt,
      action === "walk",
      action === "sleep" && time > 5,
      action === "idle" && !moment && elapsed - jump > 0.82,
      nature.fatigue,
      bounce,
    );

    const {
      phase,
      spin,
      bow,
      hop,
      roll: tapRoll,
      squash: coil,
    } = tapMotion(move, elapsed - jump, tap);
    const compression =
      squash - coil - (gesture?.squish ?? 0) - (feeling?.squeeze ?? 0);
    const roll = gesture?.roll ?? 0;
    const lift = hop + altitude + (gesture?.hop ?? 0) + (feeling?.hop ?? 0);
    pivot.position.x =
      camera.position.x +
      0.146 * margin * Math.sin(turn) +
      (gesture?.shift ?? 0) +
      1.48 * Math.sin(roll);
    pivot.position.y = lift + 1.48 * (1 - Math.cos(roll));
    pivot.scale
      .set(1 - 0.5 * compression, 1 + compression, 1 - 0.5 * compression)
      .multiplyScalar(fit);

    tilt += 0.16 * ((pet.follow || walking ? 0 : lookY * 0.025) - tilt);
    pivot.rotation.y = turn + spin + (gesture?.yaw ?? 0);
    pivot.rotation.x = tilt + bow;
    pivot.rotation.z = tapRoll + lean + roll + (gesture?.lean ?? 0);
    shadow.position.x = camera.position.x * 0.54 + (gesture?.shift ?? 0);
    shadow.scale.x =
      1 -
      hop -
      (feeling?.hop ?? 0) -
      Math.min(0.46, altitude + 0.25 * Number(action === "picked_up"));
    shadow.visible =
      !(carrying && !gallery) &&
      !["climb", "balloon_leaf", "perch", "kite", "paper_plane", "window_hide_seek"].includes(extra);
    renderer.render(scene, camera);
    afterPaint?.();
    face?.restore();
    layer?.restore();
    if (trip && trip.previous >= trip.distance) {
      play("idle");
      yaw = 0;
      trip.done();
    }
    if (
      pending ||
      walking ||
      (demo && (Number.isFinite(demo.until) || elapsed - started < 1)) ||
      moment ||
      airborne ||
      carrying ||
      Math.abs(turn - target) > 0.01 ||
      action === "walk" ||
      phase < 1 ||
      time < 1.5 ||
      (action === "sleep" && time < 14)
    ) {
      frame = requestAnimationFrame(draw);
    } else {
      timeout = window.setTimeout(
        () => {
          frame = requestAnimationFrame(draw);
        },
        action === "sleep" ? 54 : 32,
      );
    }
  }
  function pause() {
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    if (!document.hidden) draw(performance.now());
  }
  document.addEventListener("visibilitychange", pause);
  return {
    visible(on: boolean) {
      visible = on;
      last = performance.now();
      pause();
    },
    onPaint(fn?: () => void) {
      afterPaint = fn;
    },
    attention: () => nature.delight,
    expressions: () => (face ? (["Neutral", ...moods] as Mood[]) : []),
    previewExpression(mood: Mood) {
      if (face) demo = { mood, until: Infinity };
    },
    nextExpression() {
      if (!face) return;
      const mood = moods[nextMood++ % moods.length];
      demo = { mood, until: elapsed + 2.75 };
      return mood;
    },
    desktopHeight(height?: number) {
      desiredHeight = height;
      resize();
    },
    play,
    clipDuration: (name: string) => pet?.clipDuration?.(name) ?? 0,
    clip(name: string, mood?: Mood, offset = 0) {
      if (!pet?.clipDuration?.(name)) return false;
      if (name !== "flail") {
        yaw = 0;
        play("idle");
        jump = -1;
      }
      extra = name;
      pet.play?.(name, offset);
      if (mood && face) demo = { mood, until: Infinity };
      return true;
    },
    land,
    perform,
    hasTail: () =>
      !!(
        pet?.root.getObjectByName("Tail") ||
        pet?.root.getObjectByName("Tail_01")
      ),
    walk(
      direction: number,
      speed: number,
      distance: number,
      advance: (dx: number) => void,
      done: () => void,
      pause?: "sniff" | "survey",
    ) {
      play("idle");
      yaw = (direction * Math.PI) / 2;
      walking = {
        direction,
        since: elapsed,
        speed: speed * nature.pace,
        pause,
        distance,
        advance,
        done,
        previous: 0,
      };
    },
    faceFront() {
      yaw = 0;
      play("idle");
    },
    carry(dx: number, dy = 0) {
      if (!carrying) play("picked_up");
      carrying = true;
      airborne = false;
      altitude = T.MathUtils.clamp(altitude + dy, 0, 0.36);
      swingSpring.v = T.MathUtils.clamp(swingSpring.v + dx * 0.026, -2.4, 2.4);
    },
    drop() {
      carrying = false;
      airborne = true;
      vy = 0;
      altitude = Math.max(0.14, altitude);
    },
    rotate(delta: number) {
      yaw += delta;
    },
    look(x: number, y: number) {
      lookX = x;
      lookY = y;
    },
    react(onStart?: () => void) {
      if (elapsed - jump < 0.92 || pending) return;
      schedule(() => {
        if (airborne || carrying) return;
        nature.event("tap");
        move = (move + 1) % 4;
        jump = elapsed;
        tap = takes.take((["wiggle", "hop", "spin", "bow"] as const)[move]);
        onStart?.();
        if (face)
          demo = {
            mood:
              move === 2
                ? "Surprised"
                : move === 3
                  ? "Proud"
                  : move === 1
                    ? "Happy"
                    : "Curious",
            until: elapsed + 1.14,
          };
      });
    },
    show(next?: Companion) {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (pet) pet.root.removeFromParent();
      pet = next;
      renderer.renderLists.dispose();
      renderer.clear();
      takes = reactions();
      pending = undefined;
      face = undefined;
      nature = disposition();
      nextMood = 0;
      layer = undefined;
      preview = undefined;
      if (!pet) return;
      framing = 0;
      if (!pet.follow) preview = posePreview(pet);
      layer = expression(pet.root);
      face = faceRig(pet.root);
      if (!pet.play) pet.update(0);
      pet.root.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(pet.root, true);
      // A procedural rig can supply the mean standing height over idle,
      // so moving antennae and ear tips do not define the scale.
      standingHeight =
        pet.root.userData.standingHeight * pet.root.scale.y ||
        Math.max(0.01, bounds.max.y - bounds.min.y);
      camera.position.x = (bounds.min.x + bounds.max.x) / 2;
      shadow.position.x = camera.position.x * 0.54;
      pivot.position.x = camera.position.x;
      pet.root.position.x = -camera.position.x;
      pivot.add(pet.root);
      pivot.rotation.set(0, 0, 0);
      turn = tilt = yaw = lookX = lookY = 0;
      move = 0;
      jump = -1;
      elapsed = clock = 0;
      walking = null;
      swingSpring.v = swingSpring.x = landing.v = landing.x = 0;
      play("idle");
      last = performance.now();
      draw(last);
    },
    dispose() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("resize", resize);
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      shadow.geometry.dispose();
      shadow.material.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}
