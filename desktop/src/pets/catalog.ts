export interface Profile {
  name: string;
  species?: string;
  personality: string;
  order?: number;
  placeholder?: string;
  scale: number;
  walkSpeed: number;
  dialogue: Record<string, string[]>;
}
export type Character = Profile & { id: string; model?: string };
export function catalog(
  configs: Record<string, Profile>,
  urls: Record<string, string>,
): Character[] {
  const pets: Character[] = [];
  for (const [path, profile] of Object.entries(configs)) {
    const id = path.split("/").slice(-2)[0];
    if (
      !profile?.name ||
      !(profile.scale > 0) ||
      !Number.isFinite(profile.scale) ||
      !(profile.walkSpeed > 0)
    ) {
      console.warn("Invalid character config", id);
      continue;
    }
    pets.push({
      ...profile,
      id,
      model: urls[path.replace("config.json", "model.glb")],
    });
  }
  return pets.sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id),
  );
}
