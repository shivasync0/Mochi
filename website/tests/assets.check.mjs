import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const profiles = JSON.parse(
  readFileSync(new URL("../generated/profiles.json", import.meta.url), "utf8"),
);

test("the preview serves the shared pet files and sound intact", async ({
  request,
}) => {
  // A portrait or procedural fallback can mask a missing GLB during UI tests.
  const assets = new Set(["/sounds/pop.wav"]);
  for (const pet of profiles) {
    assets.add("/characters/" + encodeURIComponent(pet.id) + "/config.json");
    assets.add(pet.portrait);
    if (pet.model) assets.add(pet.model);
  }
  for (const path of assets) {
    const source = readFileSync(
      new URL("../../shared" + path, import.meta.url),
    );
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    const body = await response.body();
    expect(body.equals(source), path).toBe(true);
    if (path.endsWith(".glb")) {
      expect(body.toString("ascii", 0, 4), path).toBe("glTF");
      expect(body.readUInt32LE(8), path).toBe(body.length);
    }
    if (path.endsWith(".webp"))
      expect(body.toString("ascii", 8, 12), path).toBe("WEBP");
    if (path.endsWith(".wav"))
      expect(body.toString("ascii", 8, 12), path).toBe("WAVE");
    await response.dispose();
  }
});
