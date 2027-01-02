import { AppWindow, Box, Monitor, Wifi } from "lucide-react";
import { brand } from "../brand";
import { windowsDownload } from "../installer";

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
              {windowsDownload ? (
                <>
                  Select <a href={windowsDownload}>Download for Windows</a> to
                  get the x64 setup file.
                </>
              ) : (
                <>
                  The Windows download is coming soon. Once it’s available, get
                  the x64 installer from this page.
                </>
              )}
            </p>
          </li>
          <li>
            <h3>Run setup</h3>
            <p>
              Open the downloaded <b>.exe</b> file, choose an install folder and
              select <b>Install</b>. Setup installs {brand} for your Windows
              account.
            </p>
          </li>
          <li>
            <h3>Choose your pet</h3>
            <p>
              Open {brand} from the Start menu. Pick a portrait and set
              <b> Desktop height</b>. To bring Pip home, for example, click
              <b> Choose Pip</b>.
            </p>
          </li>
          <li>
            <h3>Find the paw in your tray</h3>
            <p>
              Click the orange paw near the clock. Try <b>Start focus</b> for a
              25-minute session or <b>Stay here</b> to keep your pet in place.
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
              Connect for setup, updates and new pets. The included pets work
              offline.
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
