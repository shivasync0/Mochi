// Opt-in network smoke test. No sign-in, installation or app launch.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import {
  windowsDownload,
  windowsRelease,
  windowsSize,
  windowsVersion,
} from "../app/installer.ts";

const site = "https://mochi-desktop-pet.vercel.app";
const releases = "https://github.com/shivasync0/Mochi/releases/download/";
const app = JSON.parse(
  readFileSync(
    new URL("../../desktop/src-tauri/tauri.conf.json", import.meta.url),
  ),
);
assert.equal(windowsVersion, app.version);
async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  assert.equal(res.status, 200, url);
  return res;
}
const paths = [
  "/",
  "/pets",
  "/how-it-works",
  "/features",
  "/privacy",
  "/setup",
];
for (const path of paths) {
  const url = site + path;
  const res = await get(url);
  assert.equal(res.url, url);
  const html = await res.text();
  assert.match(html, /<h1/);
  assert.match(html, /href="\/privacy"/);
  assert.ok(
    html.includes("github.com/shivasync0/Mochi/issues/new?title=Bug%20report"),
  );
  if (["/", "/how-it-works", "/setup"].includes(path)) {
    assert.ok(html.includes('href="' + windowsDownload + '"'));
    assert.ok(html.includes('href="' + windowsRelease + '"'));
    assert.ok(html.includes(windowsSize));
    assert.ok(html.includes("Download for Windows"));
  }
  console.log("Public page", path);
}
const chars = new URL("../../shared/characters/", import.meta.url);
const assets = ["/sounds/pop.wav"];
for (const d of readdirSync(chars, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  for (const file of readdirSync(new URL(d.name + "/", chars))) {
    if (["config.json", "model.glb", "portrait.webp"].includes(file))
      assets.push("/characters/" + d.name + "/" + file);
  }
}
for (const path of assets) {
  const src = readFileSync(new URL("../../shared" + path, import.meta.url));
  const live = Buffer.from(await (await get(site + path)).arrayBuffer());
  if (path.endsWith(".json"))
    assert.deepEqual(JSON.parse(live), JSON.parse(src));
  else assert.ok(live.equals(src), path);
}
console.log("Checked", assets.length, "pet and sound assets");
const feed = await (await get(releases + "windows-beta/latest.json")).json();
assert.equal(feed.version, windowsVersion);
const target = feed.platforms["windows-x86_64"];
assert.equal(target.url, windowsDownload);
assert.equal(
  target.signature,
  (await (await get(windowsDownload + ".sig")).text()).trim(),
);
const bytes = await (await get(windowsDownload)).arrayBuffer();
const digest = createHash("sha256").update(Buffer.from(bytes)).digest("hex");
const sums = await (
  await get(releases + "v" + windowsVersion + "/SHA256SUMS.txt")
).text();
assert.equal(sums.trim(), digest + "  " + windowsDownload.split("/").at(-1));
assert.equal(windowsSize, (bytes.byteLength / 1048576).toFixed(2) + " MiB");
console.log("Feed and checksum match", windowsVersion, windowsSize, digest);
