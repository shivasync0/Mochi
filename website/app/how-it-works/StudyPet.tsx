import { useEffect, useRef, useState } from "react";
import type profiles from "../../generated/profiles.json";
import type { Action } from "../../generated/engine/motion";
import { preferPortrait } from "../previewMode";

type Stage = ReturnType<typeof import("../stage").start>;

export function StudyPet({
  pet,
  action,
  playing,
  visible,
}: {
  pet: (typeof profiles)[number];
  action: Action;
  playing: boolean;
  visible: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage>();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!visible || preferPortrait()) return;
    let disposed = false;
    let scene: Stage | undefined;
    import("../stage")
      .then(({ start }) => {
        if (disposed) return;
        scene = start(canvas.current!, (ready) => {
          if (!disposed) setLive(ready);
        });
        setStage(scene);
      })
      .catch(() => setLive(false));
    return () => {
      disposed = true;
      scene?.dispose();
      setStage(undefined);
      setLive(false);
    };
  }, [visible]);

  useEffect(() => {
    if (!stage) return;
    // A new selection needs one frame even if the tour is paused.
    stage.visible(true);
    void stage.select(pet);
  }, [stage, pet]);
  useEffect(() => {
    if (live) stage?.play(action);
  }, [stage, live, action]);
  useEffect(() => {
    if (!live || !stage) return;
    if (playing) {
      stage.visible(true);
      return;
    }
    // A WebGL resize clears the buffer. Paint one frame after loading or
    // resizing a paused pet, without leaving the animation loop running.
    const observer = new ResizeObserver(() => {
      stage.visible(true);
      stage.visible(false);
    });
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, [stage, live, playing]);

  return (
    <div className="study-pet" aria-hidden>
      <img src={pet.portrait} alt="" style={{ opacity: live ? 0 : 1 }} />
      <canvas ref={canvas} style={{ opacity: live ? 1 : 0 }} />
    </div>
  );
}
