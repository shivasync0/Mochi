// Keep imports within each bundler's project root and resolve one copy of Three.js.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
const source = fileURLToPath(new URL(".", import.meta.url));
const web = resolve(source, "../website") === process.cwd();
if (!web && resolve(source, "../desktop") !== process.cwd())
  throw Error("Run from desktop or website");
rmSync("generated", { recursive: true, force: true });
cpSync(join(source, "pet-engine"), "generated", { recursive: true });
cpSync(join(source, "sounds"), "public/sounds", { recursive: true });
const dir = web ? "public/characters" : "generated/characters";
if (web) rmSync(dir, { recursive: true, force: true });
const profiles = [];
for (const entry of readdirSync(join(source, "characters"), {
  withFileTypes: true,
})) {
  if (!entry.isDirectory()) continue;
  const id = entry.name;
  const from = join(source, "characters", id);
  const dest = join(dir, id);
  const config = join(from, "config.json");
  if (!existsSync(config)) continue;
  const profile = JSON.parse(readFileSync(config, "utf8"));
  mkdirSync(dest, { recursive: true });
  for (const file of ["portrait.webp", "model.glb", "config.json"]) {
    if (existsSync(join(from, file)))
      cpSync(join(from, file), join(dest, file));
  }
  const url = "/characters/" + encodeURIComponent(id) + "/";
  profiles.push({
    ...profile,
    id,
    portrait: existsSync(join(from, "portrait.webp"))
      ? url + "portrait.webp"
      : "/characters/mochi/portrait.webp",
    model: existsSync(join(from, "model.glb")) ? url + "model.glb" : undefined,
  });
}
profiles.sort(
  (a, b) =>
    (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id),
);
writeFileSync("generated/profiles.json", JSON.stringify(profiles));
