import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke, isTauri } from "@tauri-apps/api/core";
import type { Scene } from "./presence";
import "./scenery.css";
export function Scenery() {
  const [scene, set] = useState<Scene | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!isTauri()) {
      const update = (e: Event) => set((e as CustomEvent<Scene | null>).detail);
      window.addEventListener("preview-scene", update);
      return () => window.removeEventListener("preview-scene", update);
    }
    let gone = false,
      received = false;
    const hook = listen<Scene | null>("scene", (e) => {
      received = true;
      if (!gone) set(e.payload);
    });
    void hook.then(async () => {
      const initial = await invoke<Scene | null>("current_scene");
      if (!gone && !received) set(initial);
    });
    return () => {
      gone = true;
      void hook.then((stop) => stop());
    };
  }, []);
  useEffect(() => {
    if (!scene || scene.text || !canvas.current) return;
    let gone = false,
      dispose: (() => void) | undefined;
    void import("./props").then(({ perform }) => {
      if (!gone && canvas.current) dispose = perform(canvas.current, scene);
    });
    return () => {
      gone = true;
      dispose?.();
    };
  }, [scene]);
  if (!scene) return null;
  if (scene.text)
    return (
      <div
        role="status"
        className={"line " + scene.kind}
        key={scene.start}
        data-level={scene.level}
        style={{ bottom: scene.h + 6 }}
      >
        <span>{scene.text}</span>
      </div>
    );
  return <canvas key={scene.start} ref={canvas} />;
}
