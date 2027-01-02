import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const [id, output] = process.argv.slice(2);
if (!/^[a-z][a-z0-9_-]{0,47}$/.test(id)) throw Error("Invalid pet ID");
function read(file, required = false) {
  const path = join("../shared/characters", id, file);
  if (!required && !existsSync(path)) return undefined;
  const bytes = readFileSync(path);
  return {
    data: bytes.toString("base64"),
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
const message = JSON.stringify({
  version: 1,
  id,
  config: read("config.json", true),
  model: read("model.glb"),
  portrait: read("portrait.webp"),
});
const path = join(output, "pet-" + id + ".mochi");
writeFileSync(path, message);
execFileSync(
  process.execPath,
  ["node_modules/@tauri-apps/cli/tauri.js", "signer", "sign", path],
  { stdio: ["ignore", "ignore", "inherit"] },
);
const signature = readFileSync(path + ".sig", "utf8").trim();
writeFileSync(path, signature + "\n" + message);
