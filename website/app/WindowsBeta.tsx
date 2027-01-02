import { Download } from "lucide-react";
import {
  windowsDownload,
  windowsRelease,
  windowsSize,
  windowsVersion,
} from "./installer";

export function WindowsBeta() {
  return (
    <a className="windows-beta" href={windowsDownload}>
      <Download size={19} aria-hidden /> Download for Windows
    </a>
  );
}

export function BetaDetails() {
  return (
    <div className="beta-details">
      Public beta · v{windowsVersion} · x64 · {windowsSize}{" "}
      <a href={windowsRelease}>Test signature &amp; checksum</a>
    </div>
  );
}
