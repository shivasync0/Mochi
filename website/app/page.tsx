"use client";
import { useEffect, useState } from "react";
import {
  PawPrint,
  Moon,
  Sun,
  ArrowDown,
  ArrowUp,
  Heart,
  Check,
  Sparkle,
} from "lucide-react";
import profiles from "../generated/profiles.json";
import { brand } from "./brand";
import { Preview } from "./Preview";
import Meadow from "./Meadow";
export default function Home() {
  const [dark, setDark] = useState(false);
  const [index, setIndex] = useState(0);
  const pet = profiles[index];
  useEffect(() => {
    setDark(matchMedia("(prefers-color-scheme:dark)").matches);
  }, []);
  return (
    <main id="home" className={dark ? "night" : ""}>
      <section className="hero">
        <Meadow />
        <header className="wrap flex items-center justify-between">
          <a href="#home" className="logo inline-flex items-center gap-2">
            <PawPrint size={36} fill="currentColor" />
            {brand}
          </a>
          <nav className="flex items-center gap-10">
            <a href="#home">Home</a>
            <a href="#pets">Meet the pets</a>
            <a href="#start">How it works</a>
          </nav>
          <button
            className="theme grid place-items-center"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <div className="wrap scene">
          <div className="copy">
            <h1>
              A little company
              <br />
              for <em>big dreams.</em>
            </h1>
            <p>
              Meet your 3D desktop pet. A tiny friend to keep you company while
              you study, code, and create.
            </p>
            <div className="actions flex items-center flex-wrap gap-7">
              <button disabled className="soon flex items-center gap-3">
                <svg
                  viewBox="0 0 22 22"
                  width="19"
                  height="19"
                  aria-hidden
                  fill="currentColor"
                >
                  <path d="M1 3.5 9 2.4V10H1zm9.5-1.3L21 1v9H10.5zM1 11.5h8v8L1 18.4zm9.5 0H21V21l-10.5-1.4z" />
                </svg>
                Coming soon
              </button>
              <a className="inline-flex gap-2 items-center" href="#pets">
                Meet the pets <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <div className="character">
            <Sparkle className="shine one" fill="currentColor" />
            <Sparkle className="shine two" fill="currentColor" />
            <Sparkle className="shine three" fill="currentColor" />
            <Preview pet={pet} />
          </div>
        </div>
      </section>
      <section className="wrap crew text-center" id="pets">
        <h2>Meet the pets</h2>
        <p>Pick a companion to see them in action.</p>
        <div className="roster grid grid-cols-3 md:grid-cols-6 gap-3">
          {profiles.map((p, i) => (
            <button
              key={p.id}
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i);
                document
                  .getElementById("home")
                  ?.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion:reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  });
              }}
            >
              <img src={p.portrait} loading="lazy" alt="" />
              <b>{p.name}</b>
              <span>{p.species}</span>
              {i === index && <Check size={20} />}
            </button>
          ))}
        </div>
        <p className="traits inline-flex items-center gap-2" aria-live="polite">
          <Heart size={18} fill="currentColor" /> {pet.name} • {pet.personality}
        </p>
      </section>
      <section id="start" className="wrap text-center">
        <h2>How it works</h2>
        <p>
          When {brand} launches, you’ll be able to download the Windows app,
          choose a pet, and keep them on your desktop. Your pick stays on your
          device.
        </p>
        <a href="#home" className="inline-flex items-center gap-2">
          Back to the top <ArrowUp size={17} />
        </a>
      </section>
    </main>
  );
}
