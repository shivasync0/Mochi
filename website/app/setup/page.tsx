import {
  ArrowUp,
  CircleHelp,
  CirclePlay,
  Monitor,
  ListChecks,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { brand } from "../brand";
import { BetaDetails, WindowsBeta } from "../WindowsBeta";
import { WindowsSetup } from "./Windows";
import { Help } from "./Help";
import GuideArt from "./GuideArt";
import "./setup.css";
import "./help.css";

export const metadata = {
  title: "Setup guide • " + brand,
  description:
    "Check Windows requirements, install " +
    brand +
    ", fix common problems and find answers about your desktop pet.",
};

export default function SetupGuide() {
  return (
    <article className="setup">
      <div className="wrap">
        <div className="setup-intro">
          <div>
            <h1>
              Setup <em>guide</em>
            </h1>
            <p>
              The {brand} public beta uses a local test certificate. Windows
              may show an unknown publisher warning. If setup is blocked,
              leave your device protections in place.
            </p>
            <div className="setup-actions">
              <WindowsBeta />
              <Link href="/how-it-works">
                <CirclePlay size={21} /> Try the demo
              </Link>
            </div>
            <BetaDetails />
          </div>
          <GuideArt />
        </div>
        <div
          className="setup-jumps"
          role="navigation"
          aria-label="In this guide"
        >
          <a href="#installation">
            <Monitor size={20} aria-hidden /> Installation
          </a>
          <a href="#requirements">
            <ListChecks size={20} aria-hidden /> Requirements
          </a>
          <a href="#troubleshooting">
            <Wrench size={20} aria-hidden /> Troubleshooting
          </a>
          <a href="#faqs">
            <CircleHelp size={20} aria-hidden /> FAQs
          </a>
        </div>
        <WindowsSetup />
        <Help />
        <div className="setup-top">
          <a href="#home">
            Back to top <ArrowUp size={17} />
          </a>
        </div>
      </div>
    </article>
  );
}
