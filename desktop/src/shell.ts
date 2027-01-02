import { useEffect, useRef, useState } from "react";
import { isTauri, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { mountScene } from "../generated/engine/renderer";
import type { RefObject } from "react";

type Settings = { locked: boolean; parked: boolean; hotkey: string };
const key = "mochi.desktop.v1";
function settings(): Settings {
  let value;
  try {
    value = JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {}
  return {
    locked: value?.locked === true,
    parked: value?.parked === true,
    hotkey: value?.hotkey ?? "Ctrl+Alt+H",
  };
}
export const preferences = settings();
export function useShell(
  chooser: boolean,
  timer: boolean,
  open: () => void,
  stage: RefObject<ReturnType<typeof mountScene> | null>,
) {
  const [visible, show] = useState(true);
  const [prefs, setPrefs] = useState({ ...preferences });
  const handle = useRef<((id: string) => void)>(() => {});
  handle.current = (id) => {
    switch (id) {
      case "chooser":
        if (!timer) open();
        return;
      case "lock":
        preferences.locked = !preferences.locked;
        break;
      case "park":
        preferences.parked = !preferences.parked;
        break;
      case "key-off":
        preferences.hotkey = "";
        break;
      case "key-h":
        preferences.hotkey = "Ctrl+Alt+H";
        break;
      case "key-f12":
        preferences.hotkey = "Ctrl+Shift+F12";
        break;
    }
    if (id !== "focus") {
      try {
        localStorage.setItem(key, JSON.stringify(preferences));
      } catch {}
      setPrefs({ ...preferences });
    }
    window.dispatchEvent(new CustomEvent("mochi-control", { detail: id }));
  };
  useEffect(() => {
    if (!isTauri()) return;
    const handlers = [
      listen<string>("mochi-menu", (e) => handle.current(e.payload)),
      listen<boolean>("mochi-visibility", (e) => {
        stage.current?.visible(e.payload);
        show(e.payload);
      }),
    ];
    return () => handlers.forEach((p) => void p.then((stop) => stop()));
  }, [stage]);
  useEffect(() => {
    if (isTauri())
      void invoke("desktop_menu", {
        panel: { chooser, timer, visible, ...prefs },
      }).catch(console.error);
  }, [chooser, timer, visible, prefs]);
}
