import { Download } from "lucide-react";
import { windowsDownload, windowsRelease, windowsVersion } from "./installer";

export function WindowsBeta() {
  return (
    <a className="windows-beta" href={windowsDownload}>
      <Download size={19} aria-hidden /> Download beta
    </a>
  );
}

export function BetaDetails() {
  return (
    <div className="beta-details">
      Windows x64 · v{windowsVersion} ·{" "}
      <a href={windowsRelease}>Test signature &amp; checksum</a>
    </div>
  );
}
