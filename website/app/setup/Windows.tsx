import { AppWindow, Box, Monitor, Wifi } from "lucide-react";
import { brand } from "../brand";
import { windowsDownload, windowsRelease, windowsVersion } from "../installer";

export const webView =
  "https://developer.microsoft.com/en-us/microsoft-edge/webview2/";
const systemType =
  "https://support.microsoft.com/en-us/windows/experience/compatibility/32-bit-and-64-bit-windows-frequently-asked-questions";

export function WindowsSetup() {
  return (
    <div className="setup-basics">
      <section id="installation" aria-labelledby="install-title">
        <h2 id="install-title">Install on Windows</h2>
        <ol className="setup-steps">
          <li>
            <h3>Download the installer</h3>
            <p>
              Get the <a href={windowsDownload}>v{windowsVersion} beta installer</a>{" "}
              (3.94 MiB). You can check its SHA-256 value against the{" "}
              <a href={windowsRelease}>GitHub release</a>. No account needed.
            </p>
          </li>
          <li>
            <h3>Run setup</h3>
            <p>
              If {brand} is running, quit it from the tray first. Open the
              downloaded <b>.exe</b> and select <b>Install</b> to set it up
              for your Windows account.
            </p>
          </li>
          <li>
            <h3>Choose your pet</h3>
            <p>
              Open {brand} from Start. Pick a portrait, set <b>Desktop height</b>{" "}
              and confirm. Choose the red panda for all 35 animation clips.
              The five other pets have simpler animations in this beta.
            </p>
          </li>
          <li>
            <h3>Find the paw in your tray</h3>
            <p>
              Right-click your pet and try <b>Play</b>. For a 25-minute focus
              session, click the orange paw near the clock and choose{" "}
              <b>Start focus</b>.
            </p>
          </li>
        </ol>
      </section>
      <section
        className="setup-specs"
        id="requirements"
        aria-labelledby="requirements-title"
      >
        <h2 id="requirements-title">System requirements</h2>
        <dl>
          <div>
            <dt>
              <Monitor aria-hidden />
              Windows x64
            </dt>
            <dd>
              Tested on Windows 11. Check <a href={systemType}>System type</a>{" "}
              in Settings → System → About for an x64-based processor.
            </dd>
          </div>
          <div>
            <dt>
              <AppWindow aria-hidden />
              Microsoft Edge WebView2
            </dt>
            <dd>
              Setup can download the <a href={webView}>WebView2 Runtime</a> if
              it’s missing.
            </dd>
          </div>
          <div>
            <dt>
              <Box aria-hidden />
              WebGL 2 graphics
            </dt>
            <dd>
              For 3D animation, your graphics hardware and driver need to
              support WebGL 2.
            </dd>
          </div>
          <div>
            <dt>
              <Wifi aria-hidden />
              Internet access
            </dt>
            <dd>
              Connect to download the installer and WebView2 if needed. The
              included pets work offline.
            </dd>
          </div>
        </dl>
        <div className="setup-platforms">
          <span>macOS</span>
          <span>Linux</span>
          <strong>Coming soon</strong>
        </div>
      </section>
    </div>
  );
}
