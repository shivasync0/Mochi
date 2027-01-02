"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  Flame,
  Star,
  Play,
  RotateCcw,
  Timer,
  Pause,
  Sparkles,
} from "lucide-react";
import { sound } from "../../generated/engine/sounds";
import profiles from "../../generated/profiles.json";

const cards = [
  {
    title: "Focus timer",
    id: "focus",
    pet: "mochi",
    text: "Study for 25 minutes, then take a 5-minute break.",
    icon: Timer,
    cue: "finish",
    end: "Break time!",
    ms: 6000,
  },
  {
    title: "XP & levels",
    id: "xp",
    pet: "ember",
    text: "Earn XP for finishing sessions and help your pet level up.",
    icon: Star,
    cue: "xp",
    end: "Level 4!",
    ms: 3200,
  },
  {
    title: "Daily streaks",
    id: "streak",
    pet: "ziggy",
    text: "Finish a focus session each day to keep your streak going.",
    icon: Flame,
    cue: "streak",
    end: "Four in a row!",
    ms: 3500,
  },
  {
    title: "Reminders",
    id: "reminder",
    pet: "pip",
    text: "Get a gentle break reminder after 30 active minutes. You can change the interval.",
    icon: Bell,
    cue: "reminder",
    end: "Sip now, debug later.",
    ms: 3800,
  },
] as const;
type Card = (typeof cards)[number];
function Readout({ id, progress: p }: { id: Card["id"]; progress: number }) {
  const done = p === 1;
  if (id === "focus") {
    const seconds = done ? 300 : Math.ceil(1500 * (1 - p));
    return (
      <div className="dial">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" />
          <circle
            cx="60"
            cy="60"
            r="54"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 * (done ? 0 : p)}
          />
        </svg>
        <strong>
          {String(Math.floor(seconds / 60)).padStart(2, "0")}:
          {String(seconds % 60).padStart(2, "0")}
        </strong>
        <span>{done ? "Break" : "Focus"}</span>
      </div>
    );
  }
  if (id === "xp") {
    const xp = Math.floor(70 + p * 30);
    return (
      <div className="ticket">
        <span>
          <Star size={20} fill="#ffc44c" /> Level {done ? 4 : 3}
        </span>
        <div className="meter">
          <div style={{ width: xp + "%" }} />
        </div>
        <small>{done ? "+30 XP earned" : xp + " / 100 XP"}</small>
      </div>
    );
  }
  if (id === "streak") {
    const days = 3 + Number(p >= 0.82);
    return (
      <div className="ticket">
        <span>
          <Flame fill="#ff9c4b" size={21} /> {days} days
        </span>
        <div className="week">
          {["M", "T", "W", "T", "F"].map((day, i) => (
            <div key={i}>
              {day}
              <i className={i < days ? "filled" : ""}>
                {i < days && <Check size={14} />}
              </i>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="ticket note">
      <span>
        <Bell size={19} fill="#ffcb71" />
        {p >= 0.75
          ? "30 min"
          : Math.min(29, 25 + Math.floor(p * 6.66)) + " min"}
      </span>
      <strong>Water break</strong>
      <small>Done · Later</small>
    </div>
  );
}
function Demo({ card }: { card: Card }) {
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const article = useRef<HTMLElement>(null);
  const offset = useRef(0);
  const done = progress === 1;
  const pet = profiles.find((p) => p.id === card.pet) ?? profiles[0];
  const Icon = card.icon;
  useEffect(() => {
    if (!running) return;
    function pauseIfHidden() {
      if (document.hidden) setRunning(false);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setRunning(false);
    });
    observer.observe(article.current!);
    document.addEventListener("visibilitychange", pauseIfHidden);
    const start = performance.now() - offset.current * card.ms;
    const tick = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / card.ms);
      offset.current = p;
      setProgress(p);
      if (p === 1) {
        clearInterval(tick);
        setRunning(false);
        sound(card.cue);
      }
    }, 50);
    return () => {
      clearInterval(tick);
      observer.disconnect();
      document.removeEventListener("visibilitychange", pauseIfHidden);
    };
  }, [card, running]);
  function toggle() {
    if (done) {
      offset.current = 0;
      setProgress(0);
    }
    if (!running) sound("start");
    setRunning(!running);
  }
  const label = running
    ? "Pause"
    : done
      ? "Replay"
      : progress
        ? "Resume"
        : "Play demo";
  const Control = running ? Pause : done ? RotateCcw : Play;
  const phase = done
    ? "finished"
    : running
      ? "running"
      : progress
        ? "paused"
        : "";
  return (
    <article ref={article} className={`demo ${card.id} ${phase}`}>
      <div className="illustration" aria-hidden>
        <div className="readout">
          <Readout id={card.id} progress={progress} />
        </div>
        <Image
          src={pet.portrait}
          width={240}
          height={240}
          sizes="(max-width: 520px) 42vw, 240px"
          alt=""
        />
        <Sparkles className="glitter" />
        {done && <b>{card.end}</b>}
      </div>
      <div className="demoText">
        <h2>
          <Icon size={25} />
          {card.title}
        </h2>
        <p>{card.text}</p>
        <div className="controls">
          <button onClick={toggle} aria-label={label + " • " + card.title}>
            <Control
              size={15}
              fill={running || !done ? "currentColor" : "none"}
            />
            {label}
          </button>
          <div className="timeline" aria-hidden>
            <i style={{ width: progress * 100 + "%" }} />
          </div>
          <span>{Math.ceil(((1 - progress) * card.ms) / 1000)}s</span>
        </div>
        <div className="sr-only" role="status">
          {done
            ? card.end
            : running
              ? "Playing " + card.title
              : progress
                ? "Paused"
                : ""}
        </div>
      </div>
    </article>
  );
}
export function Demos() {
  return (
    <div className="demos">
      {cards.map((card) => (
        <Demo key={card.id} card={card} />
      ))}
    </div>
  );
}
