import { invoke } from "@tauri-apps/api/core";
import { runs } from "./outline";
import type { mountScene } from "../generated/engine/renderer";

// Read immediately after rendering. WebGL's back buffer is discarded after presentation.
export function hitRegion(
  stage: ReturnType<typeof mountScene>,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  const copy = document.createElement("canvas");
  const ctx = copy.getContext("2d", { willReadFrequently: true })!;
  let pending = false,
    last = "",
    captured = false,
    reset = false;
  function clear() {
    last = "";
    void invoke("outline", { width: 0, height: 0, rows: [] }).catch(
      console.error,
    );
  }
  canvas.addEventListener(
    "gotpointercapture",
    () => {
      captured = true;
      clear();
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      captured = false;
    },
    { signal },
  );
  stage.onPaint(() => {
    if (pending || signal.aborted || captured) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || w > 400 || h > 350) return;
    const hud = document.querySelector<HTMLElement>(".mini .timer");
    if (hud?.dataset.working === "true") {
      if (!reset) clear();
      reset = true;
      return;
    }
    reset = false;
    if (copy.width !== w || copy.height !== h) {
      copy.width = w;
      copy.height = h;
    }
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(canvas, 0, 0, w, h);
    // Mirror the visible slice of the pet in the native Windows region.
    if (canvas.dataset.reveal !== undefined) {
      const start = Math.floor(h * Number(canvas.dataset.reveal));
      ctx.clearRect(0, start, w, h - start);
    }
    if (hud) {
      ctx.globalCompositeOperation = "source-over";
      const box = hud.getBoundingClientRect();
      ctx.fillRect(box.x, box.y, box.width, box.height);
    }
    for (const button of document.querySelectorAll(".notice-actions button")) {
      const rect = button.getBoundingClientRect();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    }
    const rows = runs(ctx.getImageData(0, 0, w, h).data, w, h);
    const id = window.devicePixelRatio + ":" + JSON.stringify(rows);
    if (last === id) return;
    pending = true;
    last = id;
    void invoke("outline", { width: w, height: h, rows })
      .catch((e) => {
        last = "";
        console.error(e);
      })
      .finally(() => (pending = false));
  });
  signal.addEventListener(
    "abort",
    () => {
      stage.onPaint();
      clear();
    },
    { once: true },
  );
}
