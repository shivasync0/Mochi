import Image from "next/image";
import {
  Check,
  Coffee,
  Download,
  MousePointer2,
  PawPrint,
  Star,
} from "lucide-react";
import profiles from "../../generated/profiles.json";
import { brand } from "../brand";
import { between, frame, type Step } from "./timeline";

type Pet = (typeof profiles)[number];

function Picker({
  pet,
  progress,
  choose,
}: {
  pet: Pet;
  progress: number;
  choose: (p: Pet) => void;
}) {
  const picked = profiles.indexOf(pet);
  const hovering = progress < 0.4 ? 0 : progress < 0.7 ? 1 : picked;
  return (
    <div className="study-picker">
      <strong>
        {progress === 1 ? "Hello, " + pet.name + "!" : "Choose a pet"}
      </strong>
      <div
        className="study-options"
        role="group"
        aria-label="Choose a pet for this demo"
      >
        {profiles.map((profile, i) => (
          <button
            key={profile.id}
            title={profile.name}
            aria-label={"Try " + profile.name}
            aria-pressed={profile === pet}
            data-highlight={i === hovering}
            onClick={() => choose(profile)}
          >
            <Image
              src={profile.portrait}
              width={80}
              height={80}
              sizes="80px"
              alt=""
            />
            {progress === 1 && i === picked && (
              <Check className="study-check" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Laptop({
  step,
  p,
  pet,
  choose,
}: {
  step: Step;
  p: number;
  pet: Pet;
  choose: (p: Pet) => void;
}) {
  const { progress, done, time, xp } = frame(step, p);
  if (step === "choose")
    return (
      <div className="study-screen study-choose">
        <Picker pet={pet} progress={progress} choose={choose} />
      </div>
    );
  const approach = between(p, 0, 0.23);
  const click = Math.sin(Math.PI * between(p, 0.19, 0.27));
  return (
    <div aria-hidden className={"study-screen study-" + step}>
      <div className="study-readout">
        {step === "download" && (
          <>
            <div className="study-brand">
              <PawPrint fill="currentColor" />
              {brand}
            </div>
            <div
              className="study-download-button"
              style={{ transform: `scale(${1 - click * 0.07})` }}
            >
              {done ? <Check /> : <Download />}
              {done
                ? "Downloaded!"
                : progress
                  ? Math.floor(progress * 100) + "%"
                  : "Download"}
              {progress > 0 && <i style={{ width: progress * 100 + "%" }} />}
            </div>
            <small>Windows</small>
          </>
        )}
        {step === "focus" && (
          <>
            <div className="study-time">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={done ? 0 : progress}
                />
              </svg>
              {time}
            </div>
            <div
              className="study-label"
              style={{ transform: `scale(${1 - click * 0.07})` }}
            >
              {done && <Coffee />}
              {done ? "Break time" : progress ? "Focusing…" : "Start focus"}
            </div>
          </>
        )}
        {step === "level" && (
          <>
            <Star
              className="study-star"
              fill="#ffc547"
              style={{
                transform: `rotate(${progress * 18 - 10}deg) scale(${1 + 0.22 * Math.sin(Math.PI * between(p, 0.57, 0.83))})`,
              }}
            />
            <strong>{done ? "Level 4!" : "Level 3"}</strong>
            <div className="study-meter">
              <i style={{ width: xp + "%" }} />
            </div>
            <small>{done ? "+30 XP" : xp + " / 100 XP"}</small>
          </>
        )}
      </div>
      {step !== "level" && p < 0.36 && (
        <MousePointer2
          className="study-cursor"
          fill="#fff"
          style={{
            right: 6 + approach * 21 + "%",
            bottom: (step === "focus" ? 1 : 10) + approach * 11 + "%",
            transform: `scale(${1 - click * 0.24})`,
            opacity: 1 - between(p, 0.28, 0.36),
          }}
        />
      )}
    </div>
  );
}
