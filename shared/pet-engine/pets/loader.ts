import { follow } from "../engine/motion.ts";
import * as T from "three";
import type { Companion } from "../engine/renderer";
import type { Character } from "./catalog";
export const clips = [
  "idle",
  "walk",
  "sit",
  "sleep",
  "happy",
  "sad",
  "picked_up",
  "jump",
] as const;
export function disposeTree(root: T.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  const bitmaps = new Set<ImageBitmap>();
  root.traverse((node) => {
    if (node instanceof T.SkinnedMesh) resources.add(node.skeleton);
    if (!(
      node instanceof T.Mesh ||
      node instanceof T.Line ||
      node instanceof T.Points
    ))
      return;
    resources.add(node.geometry);
    for (const material of [node.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof T.Texture) {
          resources.add(value);
          if (
            typeof ImageBitmap !== "undefined" &&
            value.image instanceof ImageBitmap
          )
            bitmaps.add(value.image);
        }
      }
    }
  });
  resources.forEach((item) => item.dispose());
  bitmaps.forEach((b) => b.close());
}
export function release(pet: Companion) {
  pet.root.removeFromParent();
  pet.stop?.();
  disposeTree(pet.root);
}
export async function readModel(data: ArrayBuffer): Promise<Companion> {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (!/^(blob:|data:)/.test(url)) throw Error("Use an embedded GLB");
    return url;
  });
  const { scene, animations } = await new GLTFLoader(manager).parseAsync(
    data,
    "",
  );
  const bounds = new T.Box3().setFromObject(scene, true);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) {
    disposeTree(scene);
    throw Error("Empty pet");
  }
  const root = new T.Group();
  root.add(scene);
  const center = bounds.getCenter(new T.Vector3());
  scene.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
  root.scale.setScalar(
    Math.min(3.23 / height, 3.45 / (bounds.max.x - bounds.min.x)),
  );
  const tracking = follow(scene);
  const mixer = new T.AnimationMixer(scene);
  // The bundled prototype has a periodic offline idle for GLB viewers.
  // In-app the live rig owns these channels, so blinks cannot double-fire.
  if (scene.getObjectByName("Mochi_face_soft")) {
    const idle = animations.find((clip) => clip.name === "idle");
    if (idle)
      idle.tracks = idle.tracks.filter(
        (track) =>
          !/^(Head\.|Chest\.scale|Eye_|Eyelid_|Ear_|Tail_)/.test(track.name),
      );
  }
  const actions = new Map(animations.map((a) => [a.name, mixer.clipAction(a)]));

  let current: T.AnimationAction | undefined;
  const bed = actions.get("sleep"),
    wake = actions.get("wake");
  let waking = false;
  function play(name: string, offset = 0) {
    const wakingUp =
      name === "idle" && bed && current === bed && bed.paused && wake;
    const action = wakingUp || actions.get(name);
    waking = !!wakingUp;
    if (!action) return;

    if (action === current) {
      if (name === "idle" || name === "sit") return;
      action.reset().play();
      return;
    }
    const hold =
      waking || !["idle", "walk", "picked_up", "flail"].includes(name);
    action.clampWhenFinished = hold;
    action.setLoop(hold ? T.LoopOnce : T.LoopRepeat, hold ? 1 : Infinity);
    current?.fadeOut(0.25);
    current = action.reset().fadeIn(0.25).play();
    if (offset > 0) current.time = Math.min(offset, current.getClip().duration);
  }
  play("idle");
  let last = 0;
  return {
    root,
    play,
    clipDuration: (name: string) => actions.get(name)?.getClip().duration ?? 0,
    update(t, wallDelta) {
      tracking.restore();
      const delta = Math.max(0, t - last);
      const real = wallDelta ?? delta;
      if (current === actions.get("walk"))
        current?.setEffectiveTimeScale(real ? delta / real : 0);
      mixer.update(real);
      if (waking && wake && wake.time >= wake.getClip().duration - 0.25)
        play("idle");
      last = t;
    },
    follow(t, dt, x, y, action, force, load) {
      tracking.apply(
        t,
        dt,
        waking ? 0 : x,
        waking ? 0 : y,
        action,
        force,
        !!bed && current === bed && bed.paused,
        load,
      );
    },
    stride: Number(scene.children[0]?.userData.stride) || 0.6,
    cycle: actions.get("walk")?.getClip().duration || 1.2,
    stop() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
export async function loadPet(
  profile: Character,
  signal: AbortSignal,
  placeholder: () => Promise<Companion>,
) {
  let pet: Companion | undefined;
  if (profile.model) {
    try {
      const response = await fetch(profile.model, { signal });
      if (!response.ok) throw Error("Model unavailable");
      pet = await readModel(await response.arrayBuffer());
    } catch (error) {
      signal.throwIfAborted();
      console.warn(profile.name, "using placeholder", error);
    }
  }
  pet ??= await placeholder();
  pet.root.scale.multiplyScalar(profile.scale);
  return pet;
}

// Serializing parses matters because GLTFLoader cannot cancel a parse in progress.
export function selection(
  load: (profile: Character, signal: AbortSignal) => Promise<Companion>,
  show: (pet: Companion | undefined) => void,
  fail: (error: unknown) => void,
) {
  let active: Companion | undefined;
  let controller: AbortController | undefined;
  let queue = Promise.resolve();
  return function select(profile?: Character) {
    controller?.abort();
    if (active) {
      show(undefined);
      release(active);
      active = undefined;
    }
    if (!profile) return queue;
    controller = new AbortController();
    const { signal } = controller;
    queue = queue
      .then(async () => {
        if (signal.aborted) return;
        const pet = await load(profile, signal);
        if (signal.aborted) {
          release(pet);
          return;
        }
        active = pet;
        show(pet);
      })
      .catch((error) => {
        if (!signal.aborted) fail(error);
      });
    return queue;
  };
}
