import { PawPrint, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { brand } from "../brand";
import { Demos } from "./Demos";
import "./features.css";
export const metadata = {
  title: "Features • " + brand,
  description:
    "Try short interactive previews of focus sessions, XP, streaks and reminders.",
};
export default function Features() {
  return (
    <section className="features">
      <div className="wrap">
        <div className="intro text-center">
          <span>In the desktop app</span>
          <h1>
            Little steps, <em>big wins.</em>
          </h1>
          <p>
            Try four features from the {brand} Windows beta. These demos won’t
            save progress or send notifications.
          </p>
        </div>
        <Demos />
        <aside className="devNote">
          <div className="devIcon">
            <PawPrint />
          </div>
          <div>
            <h2>More in the desktop app</h2>
            <ul className="desktop-list">
              <li>
                Right-click Mochi for nine signature moments, naps and
                expressions.
              </li>
              <li>
                Choose a display, park your pet or hide it with a shortcut.
              </li>
              <li>Save a next step in the tray while you work.</li>
              <li>
                Control sounds, reminders, big animations and optional app
                reactions.
              </li>
            </ul>
          </div>
        </aside>
        <Link className="back" href="/#pets">
          <ArrowLeft size={18} />
          Meet the pets
        </Link>
      </div>
    </section>
  );
}
