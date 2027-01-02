import { listen } from "@tauri-apps/api/event";
import { preferences, useShell } from "./shell";
import { hitRegion } from "./hit";
import {
  petHeight,
  defaultHeight,
  minHeight,
  maxHeight,
  frameFor,
} from "./size";
import { roam } from "./roam";
import { useEffect, useRef, useState } from "react";
import { isTauri, invoke } from "@tauri-apps/api/core";
import { LogicalSize } from "@tauri-apps/api/dpi";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { settings, save, sound, watchContext, audition } from "./presence";
import { Preferences } from "./Preferences";
import { progress } from "./progress";
import { PlayMenu } from "./PlayMenu";
import { available, moving } from "./acts";
import {
  Gamepad2,
  Settings2,
  Volume2,
  VolumeX,
  PawPrint,
  X,
  Check,
  Rotate3d,
  Heart,
  Sparkle,
} from "lucide-react";
import { mountScene } from "../generated/engine/renderer";
import { selection } from "../generated/pets/loader";
import { pets, load, customImage, resolvePet } from "./registry";

const sizeKey = "mochi.height.v1";
function initialHeight() {
  try {
    return petHeight(localStorage.getItem(sizeKey));
  } catch {
    return defaultHeight;
  }
}
const key = "mochi.pet.v1";
const portraits = import.meta.glob<string>(
  "../generated/characters/*/portrait.webp",
  {
    eager: true,
    import: "default",
  },
);
const portrait = (id: string) =>
  customImage(id) ||
  portraits["../generated/characters/" + id + "/portrait.webp"] ||
  portraits["../generated/characters/mochi/portrait.webp"];
function initial() {
  try {
    return pets.findIndex((p) => p.id === localStorage.getItem(key));
  } catch {
    return -1;
  }
}
const tints = [
  "#ffe0bd",
  "#dbeaff",
  "#ffdce4",
  "#ffeac8",
  "#ffdfc1",
  "#ebddff",
];
export default function App() {
  const [timer, setTimer] = useState<{ working: boolean; text: string } | null>(
    null,
  );
  const [height, setHeight] = useState(initialHeight);
  const [draft, setDraft] = useState(height);
  const [ready, setReady] = useState(false);
  const [canExpress, setCanExpress] = useState(false);
  const [mood, setMood] = useState("");
  const [panel, setPanel] = useState<"settings" | "test" | "play" | null>(null);
  const [notice, setNotice] = useState("");
  const [audio, setAudio] = useState(!settings.muted);
  useEffect(watchContext, []);
  useEffect(() => {
    const sync = () => setAudio(!settings.muted);
    window.addEventListener("mochi-presence", sync);
    return () => window.removeEventListener("mochi-presence", sync);
  }, []);
  function toggleAudio() {
    save({ muted: audio });
    if (!audio) sound("squeak");
    setAudio(!audio);
  }
  const [saved, setSaved] = useState(initial);
  const [index, setIndex] = useState(Math.max(0, saved));
  const [open, setOpen] = useState(saved < 0);
  const [linkError, setLinkError] = useState(false);
  const [requested, requestPet] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [warning, setWarning] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof mountScene> | null>(null);
  const choose = useRef<ReturnType<typeof selection> | null>(null);
  const drag = useRef({ start: 0, x: 0, screenX: 0, screenY: 0 });
  useShell(
    open,
    !!timer,
    !!timer?.working,
    (play) => {
      setOpen(true);
      setPanel(play ? "play" : null);
    },
    stage,
  );
  const pet = pets[index];
  const stats = progress.read(pet.id);
  useEffect(() => {
    if (!isTauri()) return;
    let active = true;
    async function receive() {
      if (!active) return;
      const id = await invoke<string | null>("take_link");
      if (id) requestPet(id);
    }
    const hook = listen("mochi-link", receive);
    void hook.then(receive);
    return () => {
      active = false;
      void hook.then((stop) => stop());
    };
  }, []);
  // A link arriving during focus waits for the break. Reuse built-ins offline.
  const busy = !!timer?.working;
  useEffect(() => {
    if (!requested || busy) return;
    let cancelled = false;
    void resolvePet(requested)
      .then((i) => {
        if (cancelled) return;
        setLinkError(false);
        confirm(i, height);
      })
      .catch(() => {
        if (cancelled) return;
        setOpen(true);
        setLinkError(true);
      })
      .finally(() => {
        if (!cancelled) {
          requestPet(null);
          void invoke("show_pet");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requested, busy, height]);
  useEffect(() => {
    try {
      const view = mountScene(canvas.current!);
      stage.current = view;
      const select = selection(
        load,
        (pet) => {
          view.show(pet);
          setReady(!!pet);
          setCanExpress(view.expressions().length > 0);
        },
        (e) => {
          console.error(e);
          setFailed(true);
        },
      );
      choose.current = select;
      return () => {
        void select();
        view.dispose();
        stage.current = null;
      };
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    if (choose.current) {
      setMood("");
      setFailed(false);
      void choose.current(pet);
    }
  }, [pet]);
  useEffect(() => {
    stage.current?.desktopHeight(open ? undefined : height);
    if (!isTauri()) return;
    const win = getCurrentWindow();
    const scale = Math.min(
      1,
      screen.availWidth / 900,
      screen.availHeight / 610,
    );
    const frame = frameFor(height);
    const size = open
      ? new LogicalSize(Math.floor(880 * scale), Math.floor(578 * scale))
      : new LogicalSize(frame.width, frame.height);
    const controller = new AbortController();
    void win
      .setSize(size)
      .then(async () => {
        if (controller.signal.aborted) return;
        if (open) await win.center();
        else if (canvas.current && stage.current) {
          hitRegion(stage.current, canvas.current, controller.signal);
          await roam(
            canvas.current,
            stage.current,
            pet.walkSpeed,
            pet.id,
            controller.signal,
            setTimer,
            preferences,
            setNotice,
          );
        }
      })
      .catch(console.error);
    return () => controller.abort();
  }, [open, pet, height]);
  useEffect(() => {
    if (!mood) return;
    const timer = window.setTimeout(() => setMood(""), 2750);
    return () => clearTimeout(timer);
  }, [mood]);
  function close() {
    setPanel(null);
    setDraft(height);
    if (open && saved >= 0) {
      setIndex(saved);
      setOpen(false);
    } else if (isTauri()) void getCurrentWindow().close();
  }
  function confirm(i: number, chosenHeight = draft) {
    try {
      localStorage.setItem(key, pets[i].id);
      localStorage.setItem(sizeKey, String(chosenHeight));
      setWarning(false);
    } catch {
      setWarning(true);
    }
    // Leave the sound cooldown free for the rehearsed scene.
    if (!audition.next) sound("finish");
    setDraft(chosenHeight);
    setHeight(chosenHeight);
    setSaved(i);
    setPanel(null);
    setIndex(i);
    setOpen(false);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement && e.key.startsWith("Arrow"))
        return;
      if (e.ctrlKey && e.shiftKey && e.code === "KeyD" && !timer) {
        e.preventDefault();
        setOpen(true);
        setPanel("test");
        return;
      }
      if (panel) {
        if (e.key === "Escape") setPanel(null);
        return;
      }
      if (e.repeat || e.metaKey || e.altKey || e.ctrlKey) return;
      if (timer?.working && e.key !== "Escape") return;
      if (open && e.key.toLowerCase() === "e")
        setMood(stage.current?.nextExpression() ?? "");
      if (e.key.toLowerCase() === "s") toggleAudio();
      if (e.key === "Escape") close();
      if (e.key.toLowerCase() === "c") setOpen(true);
      let i = -1;
      if (e.key === "ArrowLeft") i = (index + pets.length - 1) % pets.length;
      if (e.key === "ArrowRight") i = (index + 1) % pets.length;
      if (/^[1-9]$/.test(e.key)) i = Number(e.key) - 1;
      if (i >= 0 && i < pets.length) open ? setIndex(i) : confirm(i);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <main
      className={open ? "chooser" : "mini"}
      onContextMenu={(e) => {
        e.preventDefault();
        if (!timer?.working) setOpen(true);
      }}
    >
      <section
        className="stage"
        style={{ backgroundColor: open ? tints[index % 6] : "transparent" }}
      >
        {open && (
          <>
            <div className="brand" data-tauri-drag-region="">
              <PawPrint size={23} fill="currentColor" /> Mochi
            </div>
            {!timer && (
              <button
                aria-expanded={panel === "play"}
                className="open-play"
                onClick={() => setPanel(panel === "play" ? null : "play")}
              >
                <Gamepad2 size={20} />
                Play
              </button>
            )}
            <Sparkle className="star a" fill="currentColor" />
            <Sparkle className="star b" fill="currentColor" />
            {canExpress ? (
              <button
                className="bubble"
                aria-label="Next expression"
                title="Next expression (E)"
                onClick={() => setMood(stage.current?.nextExpression() ?? "")}
              >
                {mood || pet.dialogue.greeting[0]}
                <kbd>E</kbd>
              </button>
            ) : (
              <span className="bubble">{pet.dialogue.greeting[0]}</span>
            )}
          </>
        )}
        {!open && notice && (
          <div className="notice-actions" aria-label={notice}>
            {["Done", "Later"].map((text) => (
              <button
                key={text}
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("mochi-control", {
                      detail: text.toLowerCase(),
                    }),
                  )
                }
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {timer && !open && !notice && (
          <span className="timer" data-working={timer.working}>
            {timer.text}
          </span>
        )}
        <canvas
          ref={canvas}
          aria-label={pet.name + " interactive preview"}
          hidden={failed}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            drag.current = {
              start: e.clientX,
              x: e.clientX,
              screenX: e.screenX,
              screenY: e.screenY,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (open) {
              const box = e.currentTarget.getBoundingClientRect();
              stage.current?.look(
                (2 * (e.clientX - box.left)) / box.width - 1,
                (2 * (e.clientY - box.top)) / box.height - 1,
              );
            }
            if (open && e.currentTarget.hasPointerCapture(e.pointerId)) {
              stage.current?.rotate((e.clientX - drag.current.x) * 0.016);
              drag.current.x = e.clientX;
            }
          }}
          onPointerUp={(e) => {
            if (
              (open || !isTauri()) &&
              e.button === 0 &&
              Math.hypot(
                e.screenX - drag.current.screenX,
                e.screenY - drag.current.screenY,
              ) < 5
            ) {
              stage.current?.react();
              sound("pet");
            }
          }}
        />
        {failed && (
          <img className="still" src={portrait(pet.id)} alt={pet.name} />
        )}
        {open && (
          <small>
            <Rotate3d size={18} />
            {failed ? "Still preview" : "Drag to rotate · Tap to play"}
          </small>
        )}
      </section>
      {open && (
        <section className="panel">
          {!panel && (
            <>
              <button
                className="close tune"
                title="Activity, breaks and sound"
                aria-label="Activity settings"
                onClick={() => setPanel("settings")}
              >
                <Settings2 size={18} />
              </button>
              <button
                className="close audio"
                aria-label="Pet sounds"
                title="Pet sounds (S)"
                aria-pressed={audio}
                onClick={toggleAudio}
              >
                {audio ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button className="close" aria-label="Close" onClick={close}>
                <X size={20} />
              </button>
              <header data-tauri-drag-region="">
                <h1>Choose your pet</h1>
                <div className="growth" aria-label={pet.name + " progress"}>
                  <b>Level {stats.level}</b>
                  <progress
                    aria-label="XP toward next level"
                    value={stats.xp}
                    max={stats.threshold}
                  />
                  <span>
                    {stats.xp}/{stats.threshold} XP
                  </span>
                  <span>{stats.streak}-day streak</span>
                </div>
                {!stats.saved && (
                  <small role="status">
                    Progress is only available in this session.
                  </small>
                )}
              </header>
              <div className="cards">
                {pets.map((p, i) => (
                  <button
                    key={p.id}
                    aria-pressed={i === index}
                    onClick={() => {
                      setIndex(i);
                      sound("select");
                    }}
                  >
                    <img src={portrait(p.id)} alt="" />
                    {p.name}
                    {i === index && <Check size={17} />}
                  </button>
                ))}
              </div>
              <div className="bio" aria-live="polite">
                <strong>{pet.species || pet.name}</strong>
                <p>{pet.personality}</p>
              </div>
              <label className="petSize">
                Desktop height
                <input
                  type="range"
                  min={minHeight}
                  max={maxHeight}
                  value={draft}
                  aria-label="Desktop height"
                  aria-valuetext={draft + " pixels"}
                  onChange={(e) => setDraft(petHeight(e.target.value))}
                />
                <output>{draft} px</output>
              </label>
              <button className="confirm" onClick={() => confirm(index)}>
                <Heart size={20} fill="currentColor" />
                Choose {pet.name}
              </button>
            </>
          )}
          {panel === "play" ? (
            <PlayMenu
              name={pet.name}
              back={() => setPanel(null)}
              parked={preferences.parked}
              supported={(id) =>
                ready &&
                available(stage.current, id) &&
                !(preferences.parked && moving.has(id))
              }
              play={(id) => {
                audition.next = id;
                confirm(index);
              }}
            />
          ) : (
            panel && (
              <Preferences
                test={panel === "test"}
                back={() => setPanel(null)}
                available={(id) => available(stage.current, id)}
                tryAction={(id) => {
                  audition.next = id;
                  confirm(index);
                }}
              />
            )
          )}
        </section>
      )}
      {linkError && (
        <div role="alert">
          Could not download or verify this pet. Your saved pet is unchanged.{" "}
          <button onClick={() => setLinkError(false)}>OK</button>
        </div>
      )}
      {warning && (
        <div role="alert">
          Couldn’t save your choice for next time.
          <button onClick={() => setWarning(false)}>OK</button>
        </div>
      )}
    </main>
  );
}
