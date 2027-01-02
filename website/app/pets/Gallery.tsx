"use client";
import Image from "next/image";
import Link from "next/link";
import { preferPortrait } from "../previewMode";
import { windowsDownload } from "../installer";
import type { Mood } from "../../generated/engine/face";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Heart,
  Rotate3D,
  RotateCcw,
  X,
  ChevronRight,
  ChevronLeft,
  Sparkle,
} from "lucide-react";
import profiles from "../../generated/profiles.json";
import { sound } from "../../generated/engine/sounds";
import { AudioButton } from "../Site";
import { favorite, remember } from "../favorite";
import type { Action } from "../../generated/engine/motion";
type Stage = ReturnType<typeof import("../stage").start>;
const labels: Record<Action, string> = {
  idle: "Idle",
  walk: "Walk",
  sit: "Sit",
  sleep: "Sleep",
  jump: "Jump",
  picked_up: "Picked up",
  happy: "Happy",
  sad: "Sad",
};
type Profile = (typeof profiles)[number];
export default function Gallery() {
  const [choice, setChoice] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setChoice(favorite());
  }, []);
  const pet = profiles[active];
  useEffect(() => {
    const preview = dialog.current;
    if (preview && pet && !preview.open) {
      preview.showModal();
      preview.scrollTop = 0;
    }
  }, [pet]);
  function select() {
    const stored = remember(pet.id);
    setChoice(pet.id);
    setNotice(
      stored
        ? pet.name + " is now your website favorite. Visit Home to see them!"
        : pet.name + " selected. Browser storage is unavailable.",
    );
    sound("finish");
    dialog.current?.close();
  }
  return (
    <>
      <div className="petgrid">
        {profiles.map((p, i) => (
          <button
            className={"petcard tint" + (i % 6)}
            key={p.id}
            aria-haspopup="dialog"
            onClick={() => {
              setNotice("");
              setActive(i);
              sound("select");
            }}
          >
            <span className="sr-only">Preview </span>
            <div className="portrait">
              <Sparkle fill="currentColor" />
              <Image
                src={p.portrait}
                width={256}
                height={256}
                sizes="(max-width: 520px) 39vw, 256px"
                alt=""
              />
              {choice === p.id && (
                <span className="chosen">
                  <Heart size={14} fill="currentColor" /> Your pick
                </span>
              )}
            </div>
            <div className="summary">
              <div>
                <h2>{p.name}</h2>
                <p>{p.species}</p>
              </div>
              <ArrowUpRight />
            </div>
          </button>
        ))}
      </div>
      <p role="status" className="saved">
        {notice ||
          "Your choice stays in this browser and won’t change the desktop app."}
      </p>
      <dialog
        aria-label={pet ? pet.name + " preview" : "Pet preview"}
        ref={dialog}
        onClose={() => setActive(-1)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {pet && (
          <div className={"petDetails tint" + (active % 6)}>
            <div className="dialogTools">
              <AudioButton />
              <button
                className="theme"
                aria-label="Close preview"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <Viewer
              pet={pet}
              chosen={choice === pet.id}
              confirm={select}
              change={(d) => {
                setActive((active + d + profiles.length) % profiles.length);
                sound("select");
              }}
            />
          </div>
        )}
      </dialog>
    </>
  );
}
function Viewer({
  pet,
  chosen,
  confirm,
  change,
}: {
  pet: Profile;
  chosen: boolean;
  confirm: () => void;
  change: (d: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [player, setPlayer] = useState<Stage>();
  const [status, setStatus] = useState<
    "still" | "loading" | "ready" | "failed"
  >("loading");
  const [launch, setLaunch] = useState(false);
  const [force, setForce] = useState(false);
  const [action, setAction] = useState<Action>("idle");
  const [expression, setExpression] = useState<Mood | null>(null);
  const point = useRef({ x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!force && preferPortrait()) {
      setStatus("still");
      return;
    }
    let gone = false;
    let stage: Stage | undefined;
    import("../stage")
      .then(({ start }) => {
        if (gone) return;
        stage = start(
          ref.current!,
          (live) => {
            if (!gone) setStatus(live ? "ready" : "failed");
          },
          true,
        );
        setPlayer(stage);
      })
      .catch(() => {
        if (!gone) setStatus("failed");
      });
    return () => {
      gone = true;
      stage?.dispose();
    };
  }, [force]);

  // Keep one renderer and let the shared loader cancel a superseded model.
  useEffect(() => {
    if (!player) return;
    void player.select(pet);
    setStatus("loading");
    return () => clearTimeout(timer.current);
  }, [player, pet]);

  function browse(delta: number) {
    setAction("idle");
    setExpression(null);
    setLaunch(false);
    change(delta);
  }
  function play(name: Action) {
    const view = player;
    if (!view || status !== "ready") return;
    clearTimeout(timer.current);
    setExpression(null);
    setAction(name);
    sound(name === "happy" ? "finish" : name === "jump" ? "pet" : "select");
    if (name === "walk") {
      view.reset();
      view.rotate(0.86);
      timer.current = setTimeout(() => view.play(name), 430);
    } else view.play(name);
  }
  const ready = status === "ready";
  const expressions = ready ? player?.expressions() : undefined;
  function showFace(mood: Mood) {
    if (!expression) {
      clearTimeout(timer.current);
      setAction("idle");
      player?.reset();
    }
    player?.previewExpression(mood);
    setExpression(mood);
    sound("select");
  }
  function drop() {
    if (action === "picked_up") {
      player?.drop();
      setAction("idle");
      sound("pet");
    }
  }
  return (
    <>
      <div className="turntable">
        <button
          aria-label="Previous pet"
          className="prev"
          onClick={() => browse(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label="Next pet"
          className="next"
          onClick={() => browse(1)}
        >
          <ChevronRight />
        </button>
        {!ready && <img src={pet.portrait} alt="" />}
        <canvas
          ref={ref}
          tabIndex={ready ? 0 : -1}
          aria-label={"Rotate " + pet.name + " with the arrow keys or drag"}
          style={{
            opacity: ready ? 1 : 0,
            pointerEvents: ready ? "auto" : "none",
            touchAction: action === "picked_up" ? "none" : "pan-y",
          }}
          onKeyDown={(e) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
              e.preventDefault();
              player?.rotate(e.key === "ArrowLeft" ? -0.42 : 0.42);
            }
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || !ready) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            point.current = { x: e.clientX, y: e.clientY };
            if (action === "picked_up") player?.carry(0);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const dx = e.clientX - point.current.x,
              dy = e.clientY - point.current.y;
            if (action === "picked_up") player?.carry(dx, dy * 0.009);
            else player?.rotate(dx * 0.016);
            point.current = { x: e.clientX, y: e.clientY };
          }}
          onLostPointerCapture={drop}
        />
        <div className="hint">
          {ready ? (
            <>
              <Rotate3D size={18} />
              {action === "picked_up"
                ? "Drag and release to drop"
                : "Drag to rotate"}
            </>
          ) : status === "still" ? (
            <button
              onClick={() => {
                setForce(true);
                setStatus("loading");
              }}
            >
              Enable 3D
            </button>
          ) : status === "failed" ? (
            "3D unavailable • Still preview"
          ) : (
            "Loading 3D…"
          )}
        </div>
      </div>
      <div className="profile">
        <small>{pet.species}</small>
        <h2 aria-live="polite">{pet.name}</h2>
        <strong>{pet.personality}</strong>
        <p>{pet.about}</p>
        {status !== "still" && status !== "failed" && (
          <>
            <div className="movesTitle">
              {expressions?.length ? (
                <div className="previewTabs">
                  <button
                    aria-pressed={!expression}
                    onClick={() => play("idle")}
                  >
                    Animations
                  </button>
                  <button
                    aria-pressed={!!expression}
                    onClick={() => showFace("Neutral")}
                  >
                    Expressions
                  </button>
                </div>
              ) : (
                "Animations"
              )}
              <button
                aria-label="Reset view"
                disabled={!ready}
                onClick={() => {
                  play("idle");
                  player?.reset();
                }}
              >
                <RotateCcw size={17} />
              </button>
            </div>
            <div className="moves">
              {expression
                ? expressions?.map((name) => (
                    <button
                      key={name}
                      aria-pressed={expression === name}
                      onClick={() => showFace(name)}
                    >
                      {name}
                    </button>
                  ))
                : (Object.keys(labels) as Action[]).map((name) => (
                    <button
                      disabled={!ready}
                      key={name}
                      aria-pressed={action === name}
                      onClick={() => play(name)}
                    >
                      {labels[name]}
                    </button>
                  ))}
            </div>
          </>
        )}
        <div className="adoption">
          <a
            className="favorite"
            onClick={() => setLaunch(true)}
            href={"mochi://pet/" + pet.id}
          >
            Get this pet <ArrowUpRight size={20} aria-hidden />
          </a>
          <button
            className="savePet"
            onClick={confirm}
            aria-pressed={chosen}
            title="Save in this browser"
          >
            {chosen ? <Check /> : <Heart />}
            {chosen ? "Your chosen pet" : "Choose this pet"}
          </button>
        </div>
        <div className="launchInfo" aria-live="polite">
          {launch ? (
            <>
              <span>
                Didn’t open?{" "}
                <Link className="setupHelp" href="/setup#troubleshooting">
                  Check the Windows setup guide
                </Link>
              </span>
              {windowsDownload ? (
                <a className="getWindows" href={windowsDownload}>
                  Download for Windows
                </a>
              ) : (
                <button type="button" disabled className="getWindows">
                  Windows download · Coming soon
                </button>
              )}
            </>
          ) : (
            <span>
              Get it in the Windows app or save a favorite in this browser.
            </span>
          )}
        </div>
      </div>
    </>
  );
}
