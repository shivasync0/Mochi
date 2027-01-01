import { useEffect, useRef, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { mountScene } from "./engine/renderer";
import { selection } from "./pets/loader";
import { pets, load } from "./pets/registry";
import "./App.css";

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let index = 0;
    function fail(error: unknown) {
      console.error(error);
      setFailed(true);
    }
    let stage: ReturnType<typeof mountScene> | undefined;
    try {
      stage = mountScene(canvas.current!);
    } catch (error) {
      fail(error);
    }
    const select = selection(load, (pet) => stage?.show(pet), fail);
    function switchTo(i: number) {
      if (!stage || !pets.length) {
        setFailed(true);
        return;
      }
      index = (i + pets.length) % pets.length;
      canvas.current!.ariaLabel = pets[index].name;
      setFailed(false);
      void select(pets[index]);
    }
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Escape" && isTauri()) void getCurrentWindow().close();
      if (e.key === "ArrowRight") switchTo(index + 1);
      if (e.key === "ArrowLeft") switchTo(index - 1);
      if (/^[1-9]$/.test(e.key) && Number(e.key) <= pets.length)
        switchTo(Number(e.key) - 1);
    }
    window.addEventListener("keydown", key);
    switchTo(0);
    return () => {
      window.removeEventListener("keydown", key);
      void select();
      stage?.dispose();
    };
  }, []);
  return (
    <>
      {failed && (
        <p>Couldn't load your pet. Try the arrow keys or press Esc to exit.</p>
      )}
      <canvas ref={canvas} onContextMenu={(e) => e.preventDefault()} />
    </>
  );
}
