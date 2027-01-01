import { useEffect, useRef, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { mountScene } from "./engine/renderer";
import { createMochi } from "./pets/placeholders/mochi";
import "./App.css";

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === "Escape" && isTauri()) void getCurrentWindow().close();
    }
    window.addEventListener("keydown", close);
    let dispose: (() => void) | undefined;
    try {
      dispose = mountScene(canvas.current!, createMochi);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    return () => {
      dispose?.();
      window.removeEventListener("keydown", close);
    };
  }, []);
  return failed ? (
    <p>
      Mochi couldn't start. Check WebGL 2 support and restart the app. Press Esc
      to exit.
    </p>
  ) : (
    <canvas
      ref={canvas}
      aria-label="Mochi, a sleepy red panda in a teal hoodie"
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}
