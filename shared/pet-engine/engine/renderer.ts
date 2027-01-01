import * as T from "three";

export interface Companion {
  stop?(): void;
  play?(name: (typeof import("../pets/loader").clips)[number]): void;
  root: T.Group;
  update(seconds: number): void;
}

export function mountScene(canvas: HTMLCanvasElement) {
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
    const h = 1.98 * Math.max(1, 1 / aspect);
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
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  let timeout = 0,
    frame = 0,
    elapsed = 0,
    last = performance.now();
  function draw(now: number) {
    if (document.hidden || !pet) return;
    elapsed += Math.min(0.1, (now - last) / 1000);
    last = now;
    pet.update(elapsed);
    const phase = Math.min(1, (elapsed - jump) / 0.82);
    const pulse = Math.sin(phase * Math.PI) ** 2;
    const swing = Math.sin(phase * Math.PI * 4) * pulse;
    // Compose the reaction with the turntable and pointer tracking.
    const spin = move === 2 ? Math.PI * 2 * phase * phase * (3 - 2 * phase) : 0;
    const bow = move === 3 ? 0.38 * pulse : 0;
    const hop = move === 1 ? 0.13 * Math.sin(phase * 2 * Math.PI) ** 2 : 0;
    pivot.position.y = hop;
    turn += 0.18 * (yaw + 0.32 * lookX - turn);
    tilt += 0.16 * (lookY * 0.1 - tilt);
    pivot.rotation.y = turn + spin;
    pivot.rotation.x = tilt + bow;
    pivot.rotation.z = (move === 0 ? 0.145 : 0.05) * swing;
    shadow.scale.x = 1 - hop;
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
      pet = next;
      renderer.renderLists.dispose();
      renderer.clear();
      if (!pet) return;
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
      elapsed = 0;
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
