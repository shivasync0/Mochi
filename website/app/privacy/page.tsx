import Link from "next/link";
import { brand } from "../brand";

export const metadata = { title: "Privacy policy • " + brand };

export default function Privacy() {
  return (
    <article className="policy">
      <h1>
        Privacy <em>policy</em>
      </h1>
      <p>
        You can use the {brand} Windows beta and website without an account. We
        don’t add advertising, analytics or crash reporting to either one.
      </p>
      <h2>On your computer</h2>
      <p>
        Your pet, size, settings, progress, streaks and edited reaction lines
        stay on this PC. The task bookmark lasts until you quit. The app uses
        pointer movement, idle time, display and window geometry, and Windows
        presentation status to move your pet and time breaks. It doesn’t record
        what you type, read documents or capture your screen.
      </p>
      <h2>Optional app reactions</h2>
      <p>
        App reactions start off. When you switch them on, Windows can tell
        {brand} which app is active and, for some apps, its window title.
        Recognition happens on your PC. The app never stores or sends titles.
        Some categories use the local time or battery level. Turn off any
        category or the whole feature in Activity settings.
      </p>
      <h2>The website</h2>
      <p>
        Choosing a favorite saves the pet identifier in your browser. Clear this
        site’s data to remove it. “Get this pet” asks Windows to open the
        installed app with the pet identifier. The browser demo handles touch
        and mouse gestures locally.
      </p>
      <h2>Network connections</h2>
      <p>
        Vercel serves this site. GitHub hosts installers, update files and pet
        packs. The app checks for updates at launch and every 12 hours, and
        requests a pack if you open a link for a pet it doesn’t have. Setup may
        contact Microsoft for WebView2. These providers can receive your IP
        address, the requested file and technical request details. Your progress
        and reaction history aren’t included.
      </p>
      <h2>Feedback and controls</h2>
      <p>
        Feedback and bugs go to public GitHub issues under your GitHub account.
        Share only the details needed to reproduce a problem. Please leave out
        private screenshots, window titles and personal information. For help
        with settings or removing the app, see the{" "}
        <Link href="/setup#faqs">setup guide</Link>.
      </p>
    </article>
  );
}
