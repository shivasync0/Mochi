import { CirclePlay, Download } from "lucide-react";
import Link from "next/link";
import { brand } from "../brand";
import { windowsDownload } from "../installer";
import { WindowsSetup } from "./Windows";
import "./setup.css";

export const metadata = {
  title: "Setup guide • " + brand,
  description:
    "Check Windows requirements, install " +
    brand +
    " and choose your first desktop pet.",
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
              Get {brand} ready for Windows and help your pet settle in on your
              desktop.
            </p>
            <div className="setup-actions">
              {windowsDownload ? (
                <a className="soon" href={windowsDownload}>
                  <Download size={20} /> Download for Windows
                </a>
              ) : (
                <button className="soon" disabled>
                  <Download size={20} /> Coming soon
                </button>
              )}
              <Link href="/how-it-works">
                <CirclePlay size={21} /> Try the demo
              </Link>
            </div>
          </div>
        </div>
        <WindowsSetup />
      </div>
    </article>
  );
}
