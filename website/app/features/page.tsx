import { GitCommitHorizontal, Hammer, ArrowLeft } from "lucide-react";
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
          <span>Interactive previews</span>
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
            <GitCommitHorizontal />
            <Hammer size={21} />
          </div>
          <div>
            <h2>Developer reactions</h2>
            <p>Your pet will react to Git commits, builds, and test results.</p>
          </div>
          <span>Coming soon</span>
        </aside>
        <Link className="back" href="/#pets">
          <ArrowLeft size={18} />
          Meet the pets
        </Link>
      </div>
    </section>
  );
}
