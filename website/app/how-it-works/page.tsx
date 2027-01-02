import { ArrowRight, Download, Sparkle } from "lucide-react";
import Link from "next/link";
import { brand } from "../brand";
import { windowsDownload } from "../installer";
import Study from "./Study";
import Tour from "./Tour";
import "./tour.css";
import "./study.css";
import "./laptop.css";

export const metadata = {
  title: "How it works • " + brand,
  description:
    "Try a guided preview of the Windows download, pet chooser, focus timer and level-ups.",
};

export default function HowItWorks() {
  return (
    <section className="tour">
      <div className="wrap">
        <div className="tour-intro text-center">
          <h1>
            <Sparkle aria-hidden fill="currentColor" />
            How it <em>works</em>
            <Sparkle aria-hidden fill="currentColor" />
          </h1>
          <p>Try each step without installing anything.</p>
        </div>
        <Tour>
          <Study />
        </Tour>
        <div className="tour-links">
          {windowsDownload ? (
            <a className="soon" href={windowsDownload}>
              <Download size={20} /> Download for Windows
            </a>
          ) : (
            <button className="soon" disabled>
              <Download size={20} /> Coming soon
            </button>
          )}
          <Link href="/pets">
            Meet the pets <ArrowRight size={19} />
          </Link>
        </div>
      </div>
    </section>
  );
}
