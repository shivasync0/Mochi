"use client";
import Image from "next/image";
import { BetaDetails, WindowsBeta } from "./WindowsBeta";
import { sound } from "../generated/engine/sounds";
import { favorite } from "./favorite";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, ArrowUp, Heart, Check, Sparkle } from "lucide-react";
import profiles from "../generated/profiles.json";
import { brand } from "./brand";
import { Preview } from "./Preview";
import Meadow from "./Meadow";
export default function Home() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const current = favorite();
    const i = profiles.findIndex((p) => p.id === current);
    if (i >= 0) setIndex(i);
  }, []);
  const pet = profiles[index];

  return (
    <>
      <section className="hero">
        <Meadow />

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
              <WindowsBeta />
              <Link className="inline-flex gap-2 items-center" href="/pets">
                Meet the pets <ArrowRight size={18} />
              </Link>
            </div>
            <BetaDetails />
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
                sound("select");
                document.getElementById("home")?.scrollIntoView({
                  behavior: matchMedia("(prefers-reduced-motion:reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              <Image
                src={p.portrait}
                width={170}
                height={170}
                sizes="(max-width: 767px) 28vw, 170px"
                alt=""
              />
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
          Install {brand} on Windows and choose a pet. Right-click your new
          companion to explore Play, or start a focus session from the orange
          paw near the clock. Your progress stays on this PC.
        </p>
        <div className="flex flex-wrap justify-center gap-6">
          <Link href="/setup" className="inline-flex items-center gap-2">
            Setup guide <ArrowRight size={17} />
          </Link>
          <Link href="/how-it-works" className="inline-flex items-center gap-2">
            Try the demo <ArrowRight size={17} />
          </Link>
          <a href="#home" className="inline-flex items-center gap-2">
            Back to the top <ArrowUp size={17} />
          </a>
        </div>
      </section>
    </>
  );
}
