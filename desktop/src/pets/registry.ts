import type { Companion } from "../engine/renderer";
import { catalog, type Profile, type Character } from "./catalog";
import { loadPet } from "./loader";
export const pets = catalog(
  import.meta.glob<Profile>("../../characters/*/config.json", {
    eager: true,
    import: "default",
  }),
  import.meta.glob<string>("../../characters/*/model.glb", {
    eager: true,
    query: "?url&no-inline",
    import: "default",
  }),
);
const factories = import.meta.glob<() => Companion>(
  "./placeholders/{mochi,byte,noodle,pip,ziggy,ember}.ts",
  { import: "default" },
);
export function load(profile: Character, signal: AbortSignal) {
  return loadPet(profile, signal, async () => {
    const factory =
      factories[
        "./placeholders/" + (profile.placeholder || profile.id) + ".ts"
      ] ?? factories["./placeholders/mochi.ts"];
    const create = await factory();
    signal.throwIfAborted();
    return create();
  });
}
