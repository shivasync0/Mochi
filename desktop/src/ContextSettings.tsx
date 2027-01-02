import { useState } from "react";
import {
  ArrowLeft,
  Play,
  ChevronRight,
  Moon,
  Code2,
  GitBranch,
  Clapperboard,
  BatteryLow,
  BookOpen,
  Gamepad2,
  Video,
  Tv,
  Layers,
} from "lucide-react";
import {
  awareness,
  keys,
  reactions,
  saveAwareness,
  type Category,
} from "./awareness";
import { sensitive } from "./presence";
import "./context-settings.css";

const icons = {
  movies: Clapperboard,
  github: GitBranch,
  editors: Code2,
  stack: Layers,
  youtube: Tv,
  calls: Video,
  games: Gamepad2,
  study: BookOpen,
  battery: BatteryLow,
  night: Moon,
};

export function ContextSettings({
  back,
  preview,
}: {
  back: () => void;
  preview: (key: string) => void;
}) {
  const [selected, select] = useState<Category | null>(null);
  const [, refresh] = useState(0);
  const change = (update: Parameters<typeof saveAwareness>[0]) => {
    saveAwareness(update);
    refresh((n) => n + 1);
  };
  return (
    <section className="life-panel awareness" aria-label="Context reactions">
      <button
        className="return"
        onClick={() => (selected ? select(null) : back())}
      >
        <ArrowLeft size={16} />
        {selected ? "All reactions" : "Activity settings"}
      </button>
      {selected ? (
        <LineEditor id={selected} preview={preview} />
      ) : (
        <>
          <h2>Context reactions</h2>
          <label className="master">
            Enable on this PC
            <input
              type="checkbox"
              role="switch"
              checked={awareness.enabled}
              onChange={(e) => change({ enabled: e.target.checked })}
            />
          </label>
          <p>
            When enabled, Mochi checks the active app and, when needed, its
            window title on this PC. Titles are never saved or sent. No screen
            capture or page access.
          </p>
          <p>Choose a row to edit or preview it, even with detection off.</p>
          {keys.map((key) => {
            const Icon = icons[key];
            return (
              <div key={key} className="category">
                <button onClick={() => select(key)}>
                  <Icon size={20} />
                  <span>
                    {reactions[key][0]}
                    <small>{reactions[key][1]}</small>
                  </span>
                  <ChevronRight size={15} />
                </button>
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={reactions[key][0]}
                  checked={awareness.categories[key]}
                  onChange={(e) =>
                    change({
                      categories: {
                        ...awareness.categories,
                        [key]: e.target.checked,
                      },
                    })
                  }
                />
              </div>
            );
          })}
          <p>
            For calls or shares Windows misses, switch on Screen sharing mode in
            the tray.
          </p>
        </>
      )}
    </section>
  );
}
function LineEditor({
  id,
  preview,
}: {
  id: Category;
  preview: (key: string) => void;
}) {
  const defaults = reactions[id].slice(2).join("\n");
  const [draft, setDraft] = useState(awareness.lines[id] ?? defaults);
  function update(value: string) {
    setDraft(value);
    saveAwareness({
      lines: {
        ...awareness.lines,
        [id]: value === defaults ? undefined : value,
      },
    });
  }
  return (
    <>
      <h2>{reactions[id][0]}</h2>
      <p>{reactions[id][1]}</p>
      {id === "calls" ? (
        <p>
          Calls are always silent. With this switch on, Mochi also hides. The
          preview hides for a moment and returns.
        </p>
      ) : (
        <>
          <label>
            Bubble lines
            <textarea
              rows={5}
              maxLength={960}
              value={draft}
              onChange={(e) => update(e.target.value)}
            />
          </label>
          <p>
            Saved on this PC. Add one line per row, up to 110 characters each.
            Blank lists use the defaults. Lines rotate with at least 10 minutes
            between automatic greetings.
          </p>
          <button className="return" onClick={() => update(defaults)}>
            Restore defaults
          </button>
        </>
      )}
      <button
        className="try-context"
        disabled={sensitive()}
        onClick={() => preview("context-" + id)}
      >
        <Play size={16} />
        Try on desktop
      </button>
      <p>
        {sensitive()
          ? "Previews pause in full screen, calls and screen sharing."
          : "The preview uses a sample event. It does not turn detection on."}
      </p>
    </>
  );
}
