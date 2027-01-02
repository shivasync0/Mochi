"use client";
import { preferPortrait } from "./previewMode";
import { sound } from "../generated/engine/sounds";
import { useEffect, useRef, useState } from "react";
import type { Character } from "../generated/pets/catalog";
type Stage = ReturnType<typeof import("./stage").start>;
export function Preview({ pet }: { pet: Character & { portrait: string } }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [visible, setVisible] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [stage, setStage] = useState<Stage>();
  const [reaction, setReaction] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    function update() {
      // Keep the selected model between visits to the hero, but stop drawing.
      if (preferPortrait()) setEnabled(false);
      else if (inView) setEnabled(true);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      setVisible(inView);
      update();
    });
    motion.addEventListener("change", update);
    observer.observe(canvas.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let gone = false,
      renderer: Stage | undefined;
    import("./stage")
      .then(({ start }) => {
        if (!gone) {
          renderer = start(canvas.current!, setLive);
          setStage(renderer);
        }
      })
      .catch(() => setLive(false));
    return () => {
      gone = true;
      renderer?.dispose();
      setStage(undefined);
      setLive(false);
    };
  }, [enabled]);
  useEffect(() => {
    stage?.visible(visible);
  }, [stage, visible]);
  useEffect(() => {
    stage?.select(pet);
  }, [stage, pet]);
  useEffect(() => {
    setReaction(false);
    return () => clearTimeout(timer.current);
  }, [pet]);
  function play() {
    stage?.react();
    sound("pet");
    setReaction(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setReaction(false), 1400);
  }
  return (
    <button className="model" onClick={play}>
      <span className="sr-only">Play with {pet.name}. </span>
      <img
        alt=""
        src={pet.portrait}
        fetchPriority="high"
        style={{ opacity: live ? 0 : 1 }}
      />
      <canvas ref={canvas} style={{ opacity: live ? 1 : 0 }} />
      <span className="hello">
        {reaction ? pet.dialogue.celebration[0] : "Hi, I’m " + pet.name + "!"}
      </span>
      {reaction && (
        <span className="love" aria-hidden>
          ♥
        </span>
      )}
    </button>
  );
}
