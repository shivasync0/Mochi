"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { PawPrint, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "./brand";
import { setSound } from "../generated/engine/sounds";

const AudioState = createContext({ audio: false, toggle: () => {} });
export function Site({ children }: { children: React.ReactNode }) {
  const [audio, setAudio] = useState(false);
  function changeSound() {
    setAudio(!audio);
    setSound(!audio);
  }
  const [dark, setDark] = useState(false);
  useEffect(
    () => setDark(matchMedia("(prefers-color-scheme:dark)").matches),
    [],
  );
  return (
    <AudioState.Provider value={{ audio, toggle: changeSound }}>
      <main id="home" className={dark ? "night" : ""}>
        <Header dark={dark} toggle={() => setDark(!dark)} />
        {children}
      </main>
    </AudioState.Provider>
  );
}
function Header({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const path = usePathname();
  const features = path === "/features",
    gallery = path === "/pets";
  return (
    <header className="wrap flex items-center justify-between">
      <Link href="/" className="logo inline-flex items-center gap-2">
        <PawPrint size={36} fill="currentColor" />
        {brand}
      </Link>
      <nav className="flex items-center gap-8" aria-label="Main">
        <Link
          href="/"
          aria-current={!features && !gallery ? "page" : undefined}
        >
          Home
        </Link>
        <Link href="/features" aria-current={features ? "page" : undefined}>
          Features
        </Link>
        <Link href="/pets" aria-current={gallery ? "page" : undefined}>
          Pets
        </Link>
        <Link href="/#start">How it works</Link>
      </nav>
      <div className="shortNav">
        {!features && <Link href="/features">Features</Link>}
        {!gallery && <Link href="/pets">Pets</Link>}
      </div>
      <div className="flex gap-2">
        <AudioButton />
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
export function AudioButton() {
  const { audio, toggle } = useContext(AudioState);
  return (
    <button
      className="theme audio grid place-items-center"
      title={audio ? "Mute sounds" : "Enable sounds"}
      aria-label="Sound effects"
      aria-pressed={audio}
      onClick={toggle}
    >
      {audio ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
