import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, CircleHelp, Wrench } from "lucide-react";
import { brand } from "../brand";
import { webView } from "./Windows";

function Answer({
  question,
  children,
}: {
  question: string;
  children: ReactNode;
}) {
  return (
    <details>
      <summary>
        {question}
        <ChevronDown size={21} aria-hidden />
      </summary>
      <p>{children}</p>
    </details>
  );
}

export function Help() {
  return (
    <div className="setup-help">
      <section id="troubleshooting" aria-labelledby="fixes-title">
        <h2 id="fixes-title">
          <Wrench aria-hidden />
          Troubleshooting
        </h2>
        <Answer question="Setup asks for WebView2. What do I do?">
          Connect to the internet and retry setup. If it still fails, get the{" "}
          <b>Evergreen Bootstrapper</b> from{" "}
          <a href={webView}>Microsoft’s WebView2 page</a>. Run it, then reopen
          the {brand} installer.
        </Answer>
        <Answer question="I can’t find my pet.">
          Look for the orange paw by the clock, including under the hidden icons
          arrow. Select <b>Show {brand}</b> if it’s hidden, or use{" "}
          <b>Move to display</b> to bring it to this screen. If there’s no paw,
          open {brand} from Start.
        </Answer>
        <Answer question="Clicks go straight through my pet.">
          The pet ignores clicks while you focus. Wait for the break or choose{" "}
          <b>End focus / break</b> from the paw menu. If clicks still pass
          through, select <b>Unlock pet clicks</b> in the same menu.
        </Answer>
        <Answer question="The hide shortcut doesn’t work.">
          Use the paw menu to hide or show your pet. If another app uses{" "}
          <kbd>Ctrl + Alt + H</kbd>, open <b>Hide shortcut</b> in the menu and
          switch to <kbd>Ctrl + Shift + F12</kbd>.
        </Answer>
        <Answer question="My pet is a still picture.">
          For the desktop app, check{" "}
          <a href="https://support.microsoft.com/en-us/windows/hardware/drivers/automatically-get-recommended-and-updated-hardware-drivers">
            Windows Update for graphics drivers
          </a>
          , then reopen {brand}. On the website, reduced motion, data saver or
          limited graphics support can switch the preview to a portrait.
        </Answer>
        <Answer question="“Get this pet” didn’t open the app.">
          Open the installed Windows app, then try <b>Get this pet</b> in the{" "}
          <Link href="/pets">gallery</Link> and accept the browser’s prompt to
          open {brand}. During focus, the pet changes when the session ends. You
          can also pick a bundled pet in the app’s settings.
        </Answer>
      </section>
      <section id="faqs" aria-labelledby="faqs-title">
        <h2 id="faqs-title">
          <CircleHelp aria-hidden />
          FAQs
        </h2>
        <Answer question="Do I need an account?">
          No. {brand} remembers your pet, size and desktop preferences on this
          PC. There’s no account or cloud sync.
        </Answer>
        <Answer question="Can I use it offline?">
          Yes. All six included pets and the focus timer work offline after
          setup. Reconnect to check for app updates or download a new pet.
        </Answer>
        <Answer question="How do I change my pet or its size?">
          Outside a session, right-click your pet or open <b>Settings</b> in the
          paw menu. Choose a portrait and set <b>Desktop height</b> from 96 to
          200 pixels. The default is 128. Confirm your choice to save it.
        </Answer>
        <Answer question="Does my website favorite sync to Windows?">
          <b>Choose this pet</b> saves a favorite in this browser. To switch the
          desktop pet too, select <b>Get this pet</b> after installing {brand}{" "}
          on Windows.
        </Answer>
        <Answer question="How do I update the app?">
          The installed app checks at launch and every 12 hours. Outside a focus
          session or break, open the paw menu and select{" "}
          <b>Check for updates</b>. Once a verified update is ready, choose{" "}
          <b>Restart to update</b>.
        </Answer>
        <Answer question={"How do I uninstall " + brand + "?"}>
          Choose <b>Quit {brand}</b> from the paw menu. In Windows 11, open{" "}
          <b>Settings → Apps → Installed apps</b>. Find {brand}, open the
          three-dot menu and select{" "}
          <a href="https://support.microsoft.com/en-us/windows/apps/uninstall-or-remove-apps-and-programs-in-windows">
            Uninstall
          </a>
          .
        </Answer>
      </section>
    </div>
  );
}
