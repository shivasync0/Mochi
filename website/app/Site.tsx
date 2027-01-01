"use client";
import { useState, useEffect } from "react";
import { PawPrint, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "./brand";
import { setSound } from "../generated/engine/sounds";

export function Site({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(
    () => setDark(matchMedia("(prefers-color-scheme:dark)").matches),
    [],
  );
  return (
    <main id="home" className={dark ? "night" : ""}>
      <Header dark={dark} toggle={() => setDark(!dark)} />
      {children}
    </main>
  );
}
function Header({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const [audio, setAudio] = useState(false);
  const path = usePathname();
  const features = path === "/features";
  return (
    <header className="wrap flex items-center justify-between">
      <Link href="/" className="logo inline-flex items-center gap-2">
        <PawPrint size={36} fill="currentColor" />
        {brand}
      </Link>
      <nav className="flex items-center gap-8" aria-label="Main">
        <Link href="/" aria-current={!features ? "page" : undefined}>
          Home
        </Link>
        <Link href="/features" aria-current={features ? "page" : undefined}>
          Features
        </Link>
        <Link href="/#pets">Meet the pets</Link>
        <Link href="/#start">How it works</Link>
      </nav>
      <Link href={features ? "/" : "/features"} className="shortNav">
        {features ? "Home" : "Features"}
      </Link>
      <div className="flex gap-2">
        <button
          className="theme audio grid place-items-center"
          title={audio ? "Mute sounds" : "Enable sounds"}
          aria-label="Sound effects"
          aria-pressed={audio}
          onClick={() => {
            setAudio(!audio);
            setSound(!audio);
          }}
        >
          {audio ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          className="theme grid place-items-center"
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggle}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </header>
  );
}
