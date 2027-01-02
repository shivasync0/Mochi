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
      ready(!!pet);
    },
    () => ready(false),
  );
  function follow(e: PointerEvent) {
    if (e.pointerType === "touch") return;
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
    visible: view.visible,
    rotate: view.rotate,
    carry: view.carry,
    drop: view.drop,
    reset: view.faceFront,
    expressions: view.expressions,
    previewExpression: view.previewExpression,
    react: view.react,
    dispose() {
      window.removeEventListener("pointermove", follow);
      void select();
      view.dispose();
    },
  };
}
