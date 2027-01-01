import type { Companion } from "../generated/engine/renderer";
import {
  catalog,
  type Profile,
  type Character,
} from "../generated/pets/catalog";
import { loadPet } from "../generated/pets/loader";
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
export function load(profile: Character, signal: AbortSignal) {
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
