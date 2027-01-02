import { useState, useEffect } from "react";
import { rehearsal, actionLabel } from "./library";
import { levels } from "./living";
import { settings, save, sound } from "./presence";
import { MousePointer2, ChevronRight } from "lucide-react";
import { ContextSettings } from "./ContextSettings";
import { awareness, saveAwareness } from "./awareness";
function SettingSwitch({
  label,
  checked,
  change,
}: {
  label: string;
  checked: boolean;
  change: (on: boolean) => void;
}) {
  return (
    <label className="setting-row">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => change(event.target.checked)}
      />
    </label>
  );
}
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
    window.addEventListener("mochi-awareness", redraw);
    return () => {
      window.removeEventListener("mochi-presence", redraw);
      window.removeEventListener("mochi-awareness", redraw);
    };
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
      <h2>{test ? "Moment rehearsal" : "Activity settings"}</h2>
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
          <div className="setting-list">
            <SettingSwitch
              label="Break reminders"
              checked={settings.remindersEnabled}
              change={(remindersEnabled) => save({ remindersEnabled })}
            />
            <SettingSwitch
              label="Sounds"
              checked={!settings.muted}
              change={(on) => {
                save({
                  muted: !on,
                  volume: on && !settings.volume ? 32 : settings.volume,
                });
                if (on) sound("squeak");
              }}
            />
            <SettingSwitch
              label="Big animations"
              checked={settings.bigAnimations}
              change={(bigAnimations) => save({ bigAnimations })}
            />
            <p>Includes signature moments, shakes, jumps and dances.</p>
            <SettingSwitch
              label="App reactions"
              checked={awareness.enabled}
              change={(enabled) => saveAwareness({ enabled })}
            />
            <p>
              Uses app names and window titles only on this PC. Titles are never
              saved or sent.
            </p>
          </div>
          <button className="context-link" onClick={() => showDetail(true)}>
            <MousePointer2 size={17} />
            Context reactions · edit categories and lines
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
          {settings.remindersEnabled && (
            <>
              <label>
                Remind me every
                <select
                  value={settings.interval}
                  onChange={(e) => save({ interval: +e.target.value })}
                >
                  {[10, 15, 20, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>
                      {m} active minutes
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Five minutes away resets the clock. Later adds five active
                minutes.
              </p>
            </>
          )}
          {!settings.muted && (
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
          )}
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
