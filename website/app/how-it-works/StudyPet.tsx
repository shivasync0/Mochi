import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type profiles from "../../generated/profiles.json";
import type { Action } from "../../generated/engine/motion";
import { preferPortrait } from "../previewMode";

type Stage = ReturnType<typeof import("../stage").start>;

export function StudyPet({
  pet,
  action,
  playing,
  enabled,
}: {
  pet: (typeof profiles)[number];
  action: Action;
  playing: boolean;
  enabled: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage>();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!enabled || preferPortrait()) return;
    let disposed = false;
    let scene: Stage | undefined;
    import("../stage")
      .then(({ start }) => {
        if (disposed) return;
        scene = start(
          canvas.current!,
          (ready) => {
            if (!disposed) setLive(ready);
          },
          true,
        );
        setStage(scene);
      })
      .catch(() => setLive(false));
    return () => {
      disposed = true;
      scene?.dispose();
      setStage(undefined);
      setLive(false);
    };
  }, [enabled]);

  useEffect(() => {
    if (!stage) return;
    // A new selection needs one frame even if the tour is paused.
    stage.visible(true);
    void stage.select(pet);
  }, [stage, pet]);
  useEffect(() => {
    if (live) stage?.play(action);
  }, [stage, live, action]);
  useLayoutEffect(() => {
    if (!live || !stage) return;
    // Paint immediately. Copy the paused frame before WebGL discards its
    // buffer so a window resize can't erase the pet or restart the animation.
    stage.visible(true);
    if (playing) return;
    const source = canvas.current!;
    const paused = still.current!;
    paused.width = source.width;
    paused.height = source.height;
    paused.getContext("2d")?.drawImage(source, 0, 0);
    stage.visible(false);
  }, [stage, live, playing]);

  return (
    <div className="study-pet" aria-hidden>
      <img src={pet.portrait} alt="" style={{ opacity: live ? 0 : 1 }} />
      <canvas ref={canvas} style={{ opacity: live && playing ? 1 : 0 }} />
      {live && !playing && <canvas ref={still} />}
    </div>
  );
}
