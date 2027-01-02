"use client";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { PawPrint, Menu, X, Moon, Sun, Volume2, VolumeX } from "lucide-react";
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
        <div className="site-footer wrap">
          <Link href="/privacy">Privacy policy</Link>
          <a href="https://github.com/shivasync0/Mochi/issues/new?title=Feedback">
            Give feedback
          </a>
          <a href="https://github.com/shivasync0/Mochi/issues/new?title=Bug%20report">
            Report a bug
          </a>
          <small>GitHub reports are public. Leave out personal details.</small>
        </div>
      </main>
    </AudioState.Provider>
  );
}
function Header({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <header className="wrap flex items-center justify-between">
      <Link href="/" className="logo inline-flex items-center gap-2">
        <PawPrint size={36} fill="currentColor" />
        {brand}
      </Link>
      <div
        ref={menu}
        className="siteLinks"
        onKeyDown={(e) => {
          if (open && e.key === "Escape") {
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        <button
          ref={trigger}
          className="theme shortNav"
          aria-controls="main-links"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="main-links"
          className="flex items-center gap-8"
          aria-label="Main"
          data-open={open}
        >
          {[
            ["/", "Home"],
            ["/features", "Features"],
            ["/pets", "Pets"],
            ["/how-it-works", "How it works"],
            ["/setup", "Setup guide"],
          ].map(([href, title]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {title}
            </Link>
          ))}
        </nav>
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
