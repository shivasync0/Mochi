import { useState, useEffect } from "react";
import { rehearsal, actionLabel } from "./library";
import { levels } from "./living";
import { settings, save, sound } from "./presence";
import { MousePointer2, ChevronRight } from "lucide-react";
import { ContextSettings } from "./ContextSettings";
import { awareness } from "./awareness";
export function Preferences({
  test,
  back,
  tryAction,
  available,
}: {
  test: boolean;
  back: () => void;
  tryAction: (id: string) => void;
  available: (id: string) => boolean;
}) {
  const [, render] = useState(0);
  const [detail, showDetail] = useState(false);
  useEffect(() => {
    const redraw = () => render((i) => i + 1);
    window.addEventListener("mochi-presence", redraw);
    return () => window.removeEventListener("mochi-presence", redraw);
  }, []);
  if (!test && detail)
    return (
      <ContextSettings back={() => showDetail(false)} preview={tryAction} />
    );
  return (
    <section
      className="life-panel"
      aria-label={test ? "Moment rehearsal" : "Activity settings"}
    >
      <button className="return" onClick={back}>
        ← Back to pets
      </button>
      <h2>{test ? "Moment rehearsal" : "A rhythm of your own"}</h2>
      {test ? (
        <>
          <p>
            Choose a performance to play on your desktop. Grey buttons need
            matching model clips. Perch and window hide require a floating
            window.
          </p>
          <div className="rehearse">
            {rehearsal.map((id) => (
              <button
                key={id}
                onClick={() => tryAction(id)}
                disabled={!available(id)}
              >
                {actionLabel(id)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button className="context-link" onClick={() => showDetail(true)}>
            <MousePointer2 size={17} />
            Context reactions · {awareness.enabled ? "On" : "Off"}
            <ChevronRight size={17} />
          </button>
          <label>
            Activity <b>{levels[settings.activity]}</b>
            <input
              type="range"
              min="0"
              max="2"
              step="1"
              aria-valuetext={levels[settings.activity]}
              value={settings.activity}
              onChange={(e) => save({ activity: +e.target.value })}
            />
          </label>
          <div className="scale">
            <span>Calm</span>
            <span>Normal</span>
            <span>Playful</span>
          </div>
          <label>
            Break reminders
            <select
              value={settings.interval}
              onChange={(e) => save({ interval: +e.target.value })}
            >
              {[0, 10, 15, 20, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m ? m + " active minutes" : "Off"}
                </option>
              ))}
            </select>
          </label>
          <p>
            Five minutes away resets the clock. Later adds five active minutes.
          </p>
          <label>
            Volume <b>{settings.volume}%</b>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.volume}
              onChange={(e) => save({ volume: +e.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => {
                save({ muted: e.target.checked });
                sound("squeak");
              }}
            />
            Mute sounds
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.sharing}
              onChange={(e) => save({ sharing: e.target.checked })}
            />
            Screen sharing mode
          </label>
          <p>
            Use this for screen shares Windows doesn’t report. Pauses antics,
            reminders and sound.
          </p>
        </>
      )}
    </section>
  );
}
