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
  ) => void;
  play?(name: (typeof import("../pets/loader").clips)[number]): void;
  root: T.Group;
  update(seconds: number, wallDelta?: number): void;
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
      Math.min(2, Math.max(1.25, window.devicePixelRatio)),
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
  let walking: {
    direction: number;
    speed: number;
    advance: (dx: number) => void;
  } | null = null;
  let carrying = false,
    airborne = false,
    altitude = 0,
    vy = 0;
  const swingSpring = new Spring(66, 7),
    landing = new Spring(195, 18);
  function play(name: Action) {
    if (!pet) return;
    if (name !== "walk") walking = null;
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
  function land() {
    play("idle");
    landing.v = -2.4;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  let timeout = 0,
    frame = 0,
    elapsed = 0,
    last = performance.now();
  function draw(now: number) {
    if (document.hidden || !pet) return;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    elapsed += dt;
    last = now;
    if (airborne) {
      vy -= 10 * dt;
      altitude += vy * dt;
      if (altitude <= 0) land();
    }
    // Turn first, then start stride and displacement together.
    const target = yaw + (pet.follow || walking ? 0 : 0.07 * lookX);
    turn += (target - turn) * (1 - Math.exp(-dt * 10));
    if (walking && action !== "walk" && Math.abs(turn - target) < 0.025)
      play("walk");
    const time = elapsed - started;
    const stride =
      ((pet.stride ?? 0.6) * pet.root.scale.x * canvas.clientHeight) /
      (2 * camera.top);
    const tempo =
      walking && action === "walk"
        ? (walking.speed * (pet.cycle ?? 1.2)) / stride
        : 1;
    const delta = dt * tempo;
    clock += delta;
    step += delta;
    pet.update(clock, dt);
    const lean = swingSpring.tick(0, dt);
    const squash = landing.tick(0, dt);
    const tracking = action === "walk" || action === "sleep" ? 0 : 1;
    if (pet.follow)
      pet.follow(
        clock,
        dt,
        lookX * tracking,
        lookY * tracking,
        action,
        lean + squash + 0.025 * Math.sin(6 * time),
      );
    else preview?.(action, step, clock, dt, lookX * tracking, lookY * tracking);
    if (walking && action === "walk")
      walking.advance(
        (walking.direction * delta * stride) / (pet.cycle ?? 1.2),
      );
    const phase = Math.min(1, (elapsed - jump) / 0.82);
    const pulse = Math.sin(phase * Math.PI) ** 2;
    const swing = Math.sin(phase * Math.PI * 4) * pulse;
    // Compose the reaction with the turntable and pointer tracking.
    const spin = move === 2 ? Math.PI * 2 * phase * phase * (3 - 2 * phase) : 0;
    const bow = move === 3 ? 0.38 * pulse : 0;
    const hop = move === 1 ? 0.13 * Math.sin(phase * 2 * Math.PI) ** 2 : 0;
    pivot.position.y = hop + altitude;
    pivot.scale.set(1 - 0.5 * squash, 1 + squash, 1 - 0.5 * squash);

    tilt += 0.16 * ((pet.follow || walking ? 0 : lookY * 0.025) - tilt);
    pivot.rotation.y = turn + spin;
    pivot.rotation.x = tilt + bow;
    pivot.rotation.z = (move === 0 ? 0.145 : 0.05) * swing + lean;
    shadow.scale.x =
      1 -
      hop -
      Math.min(0.46, altitude + 0.25 * Number(action === "picked_up"));
    shadow.visible = !(carrying && !gallery);
    renderer.render(scene, camera);
    timeout = window.setTimeout(() => {
      frame = requestAnimationFrame(draw);
    }, 32);
  }
  function pause() {
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    if (!document.hidden) draw(performance.now());
  }
  document.addEventListener("visibilitychange", pause);
  return {
    play,
    land,
    walk(direction: number, speed: number, advance: (dx: number) => void) {
      play("idle");
      yaw = (direction * Math.PI) / 2;
      walking = { direction, speed, advance };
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
    react() {
      if (elapsed - jump < 0.82) return;
      move = (move + 1) % 4;
      jump = elapsed;
    },
    show(next?: Companion) {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (pet) pet.root.removeFromParent();
      pet = next;
      renderer.renderLists.dispose();
      renderer.clear();
      if (!pet) return;
      preview = posePreview(pet);
      const bounds = new T.Box3().setFromObject(pet.root, true);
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
