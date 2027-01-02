"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkle,
} from "lucide-react";
import { sound } from "../../generated/engine/sounds";
import profiles from "../../generated/profiles.json";
import { favorite } from "../favorite";
import { brand } from "../brand";
import { StudyPet } from "./StudyPet";
import { Laptop } from "./Laptop";
import { clock, duration, frame } from "./timeline";

const steps = [
  {
    id: "download",
    short: "Download",
    title: "Download " + brand,
    text: "Open the Windows installer and follow the setup steps.",
    result: "Download preview complete. No files were installed.",
    cue: "finish",
  },
  {
    id: "choose",
    short: "Choose",
    title: "Choose your pet",
    text: "Pick a pet on the laptop to join you for this tour.",
    result: "Pet selected.",
    cue: "select",
  },
  {
    id: "focus",
    short: "Focus",
    title: "Start a focus session",
    text: "Use the tray timer for 25 minutes of focus and a 5-minute break.",
    result: "Focus complete. Time for a five-minute break.",
    cue: "finish",
  },
  {
    id: "level",
    short: "Level up",
    title: "Level up together",
    text: "Earn XP with each session and watch your pet level up.",
    result: "30 XP earned. Welcome to level 4!",
    cue: "xp",
  },
] as const;

export default function Tour({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [pet, setPet] = useState(profiles[0]);
  const [p, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [reduced, setReduced] = useState(false);
  const player = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const step = steps[index];
  const length = duration[step.id];
  const ended = p === 1;
  const playing = visible && running && !ended;
  const { action, done } = frame(step.id, p);

  useEffect(() => {
    const saved = favorite();
    setPet(profiles.find((profile) => profile.id === saved) ?? profiles[0]);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const mode = () => {
      setReduced(media.matches);
      setRunning(!media.matches);
    };
    mode();
    media.addEventListener("change", mode);

    let onscreen = false;
    const sync = () => {
      const active = onscreen && !document.hidden;
      setVisible(active);
      // Keep the selected model when switching tabs. Only pause playback.
      if (active) setEntered(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      sync();
    });
    observer.observe(player.current!);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", mode);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    const tick = window.setInterval(
      () => {
        const now = performance.now();
        const next = Math.min(
          1,
          elapsed.current + (now - previous) / (length * 1000),
        );
        previous = now;
        if (
          !frame(step.id, elapsed.current).done &&
          frame(step.id, next).done
        ) {
          sound(step.cue);
        }
        elapsed.current = next;
        setProgress(next);
        if (next === 1) clearInterval(tick);
      },
      reduced ? 250 : 40,
    );
    return () => clearInterval(tick);
  }, [playing, length, step, reduced]);

  function restart(next: number, play: boolean) {
    elapsed.current = 0;
    setProgress(0);
    setIndex(next);
    setRunning(play);
  }
  function change(next: number) {
    if (next === index) return;
    sound("select");
    restart(next, !reduced);
  }
  function toggle() {
    if (ended || !running) sound("start");
    if (ended) restart(index, true);
    else setRunning(!running);
  }
  function choose(next: typeof pet) {
    setPet(next);
    // Leave enough time for the new pet to greet the visitor.
    elapsed.current = reduced ? 1 : 0.64;
    setProgress(elapsed.current);
    setRunning(!reduced);
    sound("select");
  }
  const label = ended ? "Replay" : running ? "Pause" : p ? "Resume" : "Play";
  const Control = ended ? RotateCcw : running ? Pause : Play;
  const last = index === steps.length - 1;

  return (
    <div className="tour-layout">
      <ol className="tour-steps" aria-label="Tour steps">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              aria-current={index === i ? "step" : undefined}
              aria-controls="tour-player"
              aria-label={`Step ${i + 1}. ${s.title}`}
              onClick={() => change(i)}
            >
              <span className="tour-number">{i + 1}</span>
              <span className="tour-copy">
                <strong>{s.title}</strong>
                <span>{s.text}</span>
              </span>
              <span className="tour-short">{s.short}</span>
              <ChevronRight size={21} aria-hidden />
            </button>
          </li>
        ))}
      </ol>
      <div className="tour-caption">
        <h2>{step.title}</h2>
        <p>{step.text}</p>
      </div>
      <div
        id="tour-player"
        className="tour-player"
        ref={player}
        role="group"
        aria-label={step.title + " demo"}
      >
        <div className="study-scene">
          {children}
          <Laptop step={step.id} p={p} pet={pet} choose={choose} />
          <StudyPet
            pet={pet}
            action={action}
            playing={playing}
            enabled={entered && !reduced}
          />
          {done && (
            <div className="tour-stars" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <Sparkle
                  key={i}
                  fill="currentColor"
                  style={{
                    transform: `scale(${1 + 0.32 * Math.sin(p * 32 + i * 2)})`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <div className="tour-bar">
          <button
            className="tour-play"
            onClick={toggle}
            aria-label={label + " demo"}
            title={label}
          >
            <Control size={19} fill={ended ? "none" : "currentColor"} />
          </button>
          <div className="tour-track" aria-hidden>
            <i style={{ width: p * 100 + "%" }} />
          </div>
          <span aria-hidden>
            {clock(Math.floor(p * length))} / {clock(length)}
          </span>
          <button
            className="tour-next"
            onClick={() => change(last ? 0 : index + 1)}
          >
            {last ? (
              <>
                Start over <RotateCcw size={17} />
              </>
            ) : (
              <>
                Next step <ArrowRight size={18} />
              </>
            )}
          </button>
        </div>
        <span className="sr-only" role="status">
          {step.title}.{" "}
          {done
            ? step.id === "choose"
              ? pet.name + " selected for this demo."
              : step.result
            : running
              ? "Playing"
              : p
                ? "Paused"
                : "Ready to play"}
        </span>
      </div>
    </div>
  );
}
