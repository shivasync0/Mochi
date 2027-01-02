import { mountScene, type Companion } from "../generated/engine/renderer";
import { loadPet, selection } from "../generated/pets/loader";
import type { Character } from "../generated/pets/catalog";
const factories: Record<string, () => Promise<{ default: () => Companion }>> = {
  mochi: () => import("../generated/pets/placeholders/mochi"),
  byte: () => import("../generated/pets/placeholders/byte"),
  pip: () => import("../generated/pets/placeholders/pip"),
  ziggy: () => import("../generated/pets/placeholders/ziggy"),
  noodle: () => import("../generated/pets/placeholders/noodle"),
  ember: () => import("../generated/pets/placeholders/ember"),
};
export function start(
  canvas: HTMLCanvasElement,
  ready: (live: boolean) => void,
  gallery = false,
) {
  const view = mountScene(canvas, gallery);
  let visible = true;
  let lost = false;
  let loaded = false;

  // Three restores its GPU resources first. Keep the selected model in memory
  // and use the existing portrait until it can draw again.
  function onLost(event: Event) {
    event.preventDefault();
    lost = true;
    view.visible(false);
    ready(false);
  }
  function onRestored() {
    lost = false;
    view.visible(visible);
    if (loaded) ready(true);
  }
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  const select = selection(
    (profile, signal) =>
      loadPet(profile, signal, async () => {
        const name = profile.placeholder || profile.id;
        const factory = await (
          Object.hasOwn(factories, name) ? factories[name] : factories.mochi
        )();
        signal.throwIfAborted();
        return factory.default();
      }),
    (pet) => {
      view.show(pet);
      loaded = !!pet;
      ready(loaded && !lost);
    },
    () => ready(false),
  );
  function follow(e: PointerEvent) {
    if (e.pointerType === "touch" || !visible || lost) return;
    const box = canvas.getBoundingClientRect();
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    view.look(
      clamp(((e.clientX - box.left) / box.width) * 2 - 1),
      clamp(((e.clientY - box.top) / box.height) * 2 - 1),
    );
  }
  window.addEventListener("pointermove", follow);
  return {
    select: (p?: Character) => select(p),
    play: view.play,
    perform: view.perform,
    clip: view.clip,
    clipDuration: view.clipDuration,
    visible(on: boolean) {
      visible = on;
      view.visible(on && !lost);
    },
    rotate: view.rotate,
    carry: view.carry,
    drop: view.drop,
    reset: view.faceFront,
    expressions: view.expressions,
    previewExpression: view.previewExpression,
    react: view.react,
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      window.removeEventListener("pointermove", follow);
      void select();
      view.dispose();
    },
  };
}
