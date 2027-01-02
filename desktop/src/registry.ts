import { isTauri, invoke } from "@tauri-apps/api/core";
import type { Companion } from "../generated/engine/renderer";
import {
  catalog,
  type Profile,
  type Character,
} from "../generated/pets/catalog";
import { loadPet, readModel } from "../generated/pets/loader";
export const pets = catalog(
  import.meta.glob<Profile>("../generated/characters/*/config.json", {
    eager: true,
    import: "default",
  }),
  import.meta.glob<string>("../generated/characters/*/model.glb", {
    eager: true,
    query: "?url&no-inline",
    import: "default",
  }),
);
const factories = import.meta.glob<() => Companion>(
  "../generated/pets/placeholders/{mochi,byte,noodle,pip,ziggy,ember}.ts",
  { import: "default" },
);
type Card = {
  id: string;
  profile: Profile;
  model: boolean;
  portrait: string | null;
};
const installed = new Map<string, Card>();
function add(card: Card) {
  const index = pets.findIndex((p) => p.id === card.id);
  if (index >= 0) return index;
  installed.set(card.id, card);
  return pets.push({ ...card.profile, id: card.id }) - 1;
}
export function customImage(id: string) {
  return installed.get(id)?.portrait;
}
export async function restoreCatalog() {
  if (isTauri()) {
    const cards = await invoke<Card[]>("installed_pets");
    cards.forEach(add);
  }
}
export async function resolvePet(id: string) {
  const bundled = pets.findIndex((p) => p.id === id);
  if (bundled >= 0) return bundled;
  return add(await invoke<Card>("install_pet", { id }));
}
export async function load(profile: Character, signal: AbortSignal) {
  if (installed.get(profile.id)?.model) {
    const data = await invoke<ArrayBuffer>("installed_model", {
      id: profile.id,
    });
    signal.throwIfAborted();
    const pet = await readModel(data);
    pet.root.scale.multiplyScalar(profile.scale);
    return pet;
  }
  return loadPet(profile, signal, async () => {
    const factory =
      factories[
        "../generated/pets/placeholders/" +
          (profile.placeholder || profile.id) +
          ".ts"
      ] ?? factories["../generated/pets/placeholders/mochi.ts"];
    const create = await factory();
    signal.throwIfAborted();
    return create();
  });
}
