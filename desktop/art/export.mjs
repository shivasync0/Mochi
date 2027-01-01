import { stride } from "./walk.mjs";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";
import { skin } from "./skin.mjs";
import { animate } from "./motion.mjs";

// The Three.js exporter expects the browser's asynchronous FileReader for binary output.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { rig, bones } = skin();
rig.userData.stride = stride;
const animations = animate(bones);
rig.updateMatrixWorld(true);
const bytes = await new GLTFExporter().parseAsync(rig, {
  binary: true,
  animations,
  trs: true,
});
writeFileSync("../shared/characters/mochi/model.glb", new Uint8Array(bytes));
console.log(
  bytes.byteLength,
  animations.map((a) => a.name),
);
