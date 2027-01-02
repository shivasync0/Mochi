import { settings as life, save, context, notify } from "./presence";
import {
  availableMonitors,
  primaryMonitor,
  type Monitor,
} from "@tauri-apps/api/window";
import { displayId, destination } from "./screens";
import { useEffect, useRef, useState } from "react";
import { isTauri, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { mountScene } from "../generated/engine/renderer";
import type { RefObject } from "react";

type Settings = {
  locked: boolean;
  parked: boolean;
  monitor: string;
  hotkey: string;
};
const key = "mochi.desktop.v1";
function settings(): Settings {
  let value;
  try {
    value = JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {}
  return {
    locked: value?.locked === true,
    parked: value?.parked === true,
    monitor: value?.monitor ?? "",
    hotkey: value?.hotkey ?? "Ctrl+Alt+H",
  };
}
export const preferences = settings();
export function useShell(
  chooser: boolean,
  timer: boolean,
  working: boolean,
  open: (play?: boolean) => void,
  stage: RefObject<ReturnType<typeof mountScene> | null>,
) {
  const [bookmark, mark] = useState("");
  const [update, setUpdate] = useState("");
  const checking = useRef(false);
  const ready = useRef(false);
  async function checkUpdate(manual = false) {
    if (checking.current) return;
    checking.current = true;
    try {
      if (ready.current) {
        if (manual && !timer) await invoke("apply_update");
        return;
      }
      if (manual) setUpdate("Checking for updates…");
      const status = await invoke<string>("check_update");
      ready.current = !["current", "disabled"].includes(status);
      setUpdate(
        ready.current
          ? "Restart to update · " + status
          : status === "disabled"
            ? ""
            : manual
              ? "Up to date · Check again"
              : "Check for updates",
      );
    } catch {
      ready.current = false;
      setUpdate(manual ? "Update unavailable · Retry" : "Check for updates");
    } finally {
      checking.current = false;
    }
  }
  useEffect(() => {
    if (!isTauri()) return;
    void checkUpdate();
    const t = setInterval(() => void checkUpdate(), 12 * 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const [sharing, setSharing] = useState(life.sharing);
  useEffect(() => {
    const update = () => setSharing(life.sharing);
    window.addEventListener("mochi-presence", update);
    return () => window.removeEventListener("mochi-presence", update);
  }, []);
  const [visible, show] = useState(true);
  const [prefs, setPrefs] = useState({ ...preferences });
  const [screens, setScreens] = useState<{
    list: Monitor[];
    primary: Monitor | null;
  }>({ list: [], primary: null });
  useEffect(() => {
    if (!isTauri()) return;
    let disposed = false,
      last = "";
    const refresh = async () => {
      const [list, primary] = await Promise.all([
        availableMonitors(),
        primaryMonitor(),
      ]);
      const next = JSON.stringify([list, primary]);
      if (disposed || last === next) return;
      last = next;
      setScreens({ list, primary });
      window.dispatchEvent(
        new CustomEvent("mochi-control", { detail: "screens" }),
      );
    };
    void refresh();
    const poll = setInterval(() => void refresh(), 5000);
    return () => {
      disposed = true;
      clearInterval(poll);
    };
  }, []);
  const handle = useRef<(id: string) => void>(() => {});
  handle.current = (id) => {
    if (id === "sharing") {
      save({ sharing: !life.sharing });
      return;
    }
    if (id === "update") {
      void checkUpdate(true);
      return;
    }
    if (id.startsWith("screen-")) {
      const i = Number(id.slice(7));
      if (!screens.list[i]) return;
      preferences.monitor = displayId(screens.list[i], i);
    }
    if (id.startsWith("mark-")) {
      mark(id.slice(5));
      return;
    }
    if (id === "resume") {
      const action = new CustomEvent("mochi-control", {
        detail: "resume",
        cancelable: true,
      });
      if (!window.dispatchEvent(action)) mark("");
      return;
    }
    switch (id) {
      case "play":
      case "chooser":
        if (!timer) open(id === "play");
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
        context.hidden = !e.payload;
        notify();
        stage.current?.visible(e.payload);
        show(e.payload);
      }),
    ];
    return () => handlers.forEach((p) => void p.then((stop) => stop()));
  }, [stage]);
  useEffect(() => {
    if (isTauri())
      void invoke("desktop_menu", {
        panel: {
          chooser,
          sharing,
          bookmark,
          working,
          update,
          timer,
          visible,
          ...prefs,
          screens: screens.list.map(
            (m, i) =>
              (destination(screens.list, prefs.monitor, screens.primary)
                ?.name === m.name
                ? "✓ "
                : "") +
              "Display " +
              (i + 1) +
              " · " +
              m.size.width +
              " × " +
              m.size.height +
              " · " +
              Math.round(m.scaleFactor * 100) +
              "%",
          ),
        },
      }).catch(console.error);
  }, [
    sharing,
    chooser,
    timer,
    visible,
    prefs,
    screens,
    bookmark,
    update,
    working,
  ]);
}
