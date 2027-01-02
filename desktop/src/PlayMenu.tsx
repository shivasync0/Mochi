import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpFromLine,
  Armchair,
  Bell,
  CircleDot,
  CloudMoon,
  Frown,
  Footprints,
  Hand,
  Laugh,
  Moon,
  MousePointer2,
  Music,
  PanelTop,
  ScanEye,
  Search,
  Sparkles,
  Sun,
  Tornado,
  VenetianMask,
  Wind,
  Angry,
  Mountain,
  HeartHandshake,
  Star,
  RotateCcw,
  BedDouble,
  CloudRain,
  Coffee,
  Eye,
  Heart,
  Diamond as KiteIcon,
  Leaf,
  MoveHorizontal,
  Origami,
  PawPrint,
  Pencil,
  Play,
  Smile,
  Stars,
  Swords,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { settings, save, sensitive } from "./presence";
import { categories, actionLabel } from "./library";
import "./play-menu.css";

const badges: Record<string, typeof Play> = {
  pillow_fort: BedDouble,
  balloon_leaf: Leaf,
  chai_stall: Coffee,
  doodle: Pencil,
  window_hide_seek: Eye,
  kite: KiteIcon,
  rain_cloud: CloudRain,
  paper_plane: Origami,
  ninja: Swords,
  happy: Heart,
  chase: MousePointer2,
  peek: ScanEye,
  dizzy: RotateCcw,
  sneeze: Wind,
  dance: Music,
  climb: Mountain,
  perch: PanelTop,
  juggle: CircleDot,
  catch_leaf: Leaf,
  walk: Footprints,
  sniff: Search,
  survey: Eye,
  jump: ArrowUpFromLine,
  picked_up: Hand,
  idle: PawPrint,
  Giggling: Laugh,
  Shy: HeartHandshake,
  Dizzy: Tornado,
  Mischievous: VenetianMask,
  Amazed: Sparkles,
  Sulky: Angry,
  Proud: Star,
  sad: Frown,
  belly_up: Moon,
  tail_hug: Heart,
  sitting_nap: CloudMoon,
  sit: Armchair,
  wake: Sun,
  reminder: Bell,
  sleep: BedDouble,
};
const tabs = Object.keys(categories) as (keyof typeof categories)[];
export function PlayMenu({
  name,
  back,
  supported,
  play,
  parked,
}: {
  name: string;
  back: () => void;
  supported: (id: string) => boolean;
  play: (id: string) => void;
  parked: boolean;
}) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const refresh = () => redraw((n) => n + 1);
    window.addEventListener("mochi-presence", refresh);
    return () => window.removeEventListener("mochi-presence", refresh);
  }, []);
  const [choice, pick] = useState<keyof typeof categories>("Moments");
  const visible = tabs.filter((tab) => categories[tab].some(supported));
  const tab = visible.includes(choice) ? choice : (visible[0] ?? "Moves");
  const actions = categories[tab].filter(supported);
  const quiet = sensitive();
  const icon =
    tab === "Faces"
      ? Smile
      : tab === "Rest"
        ? BedDouble
        : tab === "Moves"
          ? PawPrint
          : Stars;
  return (
    <section className="life-panel play-menu" aria-label="Play with your pet">
      <div className="play-head">
        <button onClick={back}>
          <ArrowLeft size={17} />
          Back to pets
        </button>
        <button
          aria-label="Play sounds"
          aria-pressed={!settings.muted}
          onClick={() => save({ muted: !settings.muted })}
        >
          {settings.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <input
          aria-label="Play volume"
          type="range"
          value={settings.volume}
          onChange={(e) => save({ volume: +e.target.value })}
          min={0}
          max={100}
        />
      </div>
      <h2>Play with {name}</h2>
      <p role="status">
        {settings.sharing
          ? "End screen sharing mode in the tray to play."
          : quiet
            ? "Play pauses while Windows is in full screen or presentation mode."
            : "Choose an action to play on your desktop."}
      </p>
      <div className="play-tabs" role="group" aria-label="Action groups">
        {visible.map((key) => (
          <button
            key={key}
            aria-pressed={key === tab}
            onClick={() => pick(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <div
        className="play-list"
        key={tab}
        data-dense={actions.length > 9}
        aria-label={tab}
      >
        {actions.map((id) => {
          const Icon = badges[id] || icon;
          return (
            <button key={id} disabled={quiet} onClick={() => play(id)}>
              <Icon size={22} strokeWidth={2.2} />
              {actionLabel(id)}
            </button>
          );
        })}
      </div>
      <p className="play-tip">
        {parked
          ? "Unpark in the tray to use travel actions."
          : actions.includes("perch") || actions.includes("window_hide_seek")
            ? "Window games need space above a floating window."
            : tab === "Rest"
              ? "Break reminder shows the next of seven messages for 10 seconds."
              : "Gently stroke your pet’s head to make up after a shake."}
      </p>
      <div className="play-start">
        {supported("shake") && (
          <button disabled={quiet} onClick={() => play("shake")}>
            <MoveHorizontal size={19} />
            Try a shake
          </button>
        )}
        <button disabled={quiet} onClick={() => play("focus")}>
          <Timer size={17} />
          Focus · 25 min
        </button>
      </div>
    </section>
  );
}
