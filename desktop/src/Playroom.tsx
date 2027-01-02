// Local development surface for the same renderer, pointer handling and performance scheduler.
import { useEffect, useRef, useState } from "react";
import { PhysicalPosition, PhysicalSize } from "@tauri-apps/api/dpi";
import { PawPrint, Volume2, VolumeX, MoveHorizontal } from "lucide-react";
import { mountScene } from "../generated/engine/renderer";
import { load, pets } from "./registry";
import { signatures } from "./living";
import { context, settings, save, notify } from "./presence";
import { Scenery } from "./Scenery";
import { roam } from "./roam";
import "./playroom.css";

const names = [
  "Pillow fort",
  "Balloon & leaf",
  "Chai stall",
  "Doodle",
  "Hide & seek",
  "Kite",
  "Rain cloud",
  "Paper plane",
  "Ninja",
];
function send(detail: string) {
  window.dispatchEvent(new CustomEvent("mochi-control", { detail }));
}

export function Playroom() {
  const field = useRef<HTMLDivElement>(null),
    mat = useRef<HTMLDivElement>(null);
  const pet = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [hint, setHint] = useState("Loading Mochi…");
  const [timer, setTimer] = useState(""),
    [notice, setNotice] = useState("");
  const [muted, mute] = useState(settings.muted),
    [volume, level] = useState(settings.volume);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const controller = new AbortController(),
      signal = controller.signal;
    const c = canvas.current!,
      area = field.current!,
      wrap = pet.current!;
    const cursor = { x: area.clientWidth / 2, y: area.clientHeight / 2 };
    area.addEventListener(
      "pointermove",
      (e) => {
        const r = area.getBoundingClientRect();
        cursor.x = e.clientX - r.left;
        cursor.y = e.clientY - r.top;
      },
      { signal },
    );
    function check() {
      context.hidden = document.hidden;
      context.quiet = !!document.fullscreenElement;
      notify();
    }
    document.addEventListener("visibilitychange", check, { signal });
    document.addEventListener("fullscreenchange", check, { signal });
    check();
    let cleanup = () => {};
    async function show() {
      const profile = pets.find((p) => p.id === "mochi")!;
      const stage = mountScene(c);
      cleanup = () => stage.dispose();
      stage.desktopHeight(128);
      const model = await load(profile, signal);
      if (signal.aborted) return;
      stage.show(model);
      if (!stage.clipDuration("flail"))
        throw Error("The Mochi model is unavailable.");
      let surface: AbortController | undefined;
      async function fit() {
        surface?.abort();
        surface = new AbortController();
        const rect = mat.current!.getBoundingClientRect(),
          bounds = area.getBoundingClientRect();
        context.edge = [
          rect.left - bounds.left,
          rect.top - bounds.top,
          rect.right - bounds.left,
          rect.bottom - bounds.top,
        ];
        const full = {
          position: new PhysicalPosition(0, 0),
          size: new PhysicalSize(area.clientWidth, area.clientHeight - 21),
        };
        await roam(
          c,
          stage,
          profile.walkSpeed,
          profile.id,
          surface.signal,
          (value) => setTimer(value?.text || ""),
          undefined,
          setNotice,
          {
            area: { ...full, workArea: full, scaleFactor: 1, name: "Playroom" },
            cursor,
            surface: {
              outerSize: async () =>
                new PhysicalSize(c.clientWidth, c.clientHeight),
              outerPosition: async () =>
                new PhysicalPosition((area.clientWidth - c.clientWidth) / 2, 0),
              setSize: async () => {},
              setPosition: async (pos) => {
                if (!("x" in pos)) return;
                const dx =
                  Math.max(0, 31 - pos.x) -
                  Math.max(0, pos.x + 239 - area.clientWidth);
                wrap.style.setProperty("--bubble-x", dx + "px");
                wrap.style.setProperty(
                  "--bubble-y",
                  pos.y < 111 ? "298px" : "0px",
                );
                wrap.style.transform =
                  "translate(" + pos.x + "px," + pos.y + "px)";
              },
              setIgnoreCursorEvents: async (ignore) => {
                wrap.style.pointerEvents = ignore ? "none" : "auto";
              },
              setAlwaysOnTop: async () => {},
            },
          },
        );
      }
      const resize = new ResizeObserver(() => void fit());
      resize.observe(area);
      cleanup = () => {
        resize.disconnect();
        surface?.abort();
        stage.dispose();
      };
      setHint("Drag Mochi back and forth quickly. Stroke his head to make up.");
      setReady(true);
    }
    void show().catch(() => {
      if (!signal.aborted)
        setHint("Couldn’t load the 3D model. Reload with WebGL enabled.");
    });
    return () => {
      controller.abort();
      cleanup();
    };
  }, []);

  return (
    <main className="playroom">
      <header>
        <b>
          <PawPrint fill="currentColor" size={23} /> Mochi
        </b>
        <div className="sound-controls">
          <button
            aria-label="Sound effects"
            aria-pressed={!muted}
            onClick={() => {
              save({ muted: !muted });
              mute(!muted);
            }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            {muted ? "Sound off" : "Sound on"}
          </button>
          <input
            aria-label="Volume"
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => {
              level(+e.target.value);
              save({ volume: +e.target.value });
            }}
          />
        </div>
      </header>
      <div className="yard" ref={field}>
        <div className="card-edge" ref={mat}>
          <div>
            <i />
            <i />
            <i />
          </div>
          <h1>Play with Mochi</h1>
          <p>{hint}</p>
        </div>
        <div className="mini player" ref={pet}>
          <canvas
            ref={canvas}
            aria-label="Drag Mochi"
            onPointerDown={(e) => {
              if (e.button === 0)
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
          />
          <div className="effects">
            <Scenery />
          </div>
          {notice && (
            <div className="notice-actions">
              <button onClick={() => send("done")}>Done</button>
              <button onClick={() => send("later")}>Later</button>
            </div>
          )}
        </div>
      </div>
      <footer>
        <button
          className="practice"
          disabled={!ready || !!timer}
          onClick={() => send("try-shake")}
        >
          <MoveHorizontal size={18} />
          Try a shake
        </button>
        <select
          aria-label="Moment"
          value=""
          disabled={!ready || !!timer}
          onChange={(e) => send("try-" + e.target.value)}
        >
          <option value="" disabled>
            Play a moment
          </option>
          {signatures.map((id, i) => (
            <option key={id} value={id}>
              {names[i]}
            </option>
          ))}
        </select>
        <button disabled={!ready} onClick={() => send("focus")}>
          {timer ? timer + " · End" : "Start focus"}
        </button>
      </footer>
    </main>
  );
}
