# Mochi website

The [public website](https://mochi-desktop-pet.vercel.app) serves the Windows beta. From this directory in PowerShell, run `npm ci` once, then `npm run dev`. Open http://localhost:3000. For a production preview run `npm run build` and then `npm start`.

## Run the website checks

Use Node 24. Run these commands from `website` after `npm ci`. On Windows, the desktop tests use installed Microsoft Edge. On macOS or Linux, install Chromium alongside WebKit with `npx playwright install chromium webkit`.

```powershell
npx playwright install webkit
npm run check:preview
```

This builds the site, runs the timing tests and starts a temporary production server on port 3100 for Playwright. Keep 3100 free. The tests refuse to reuse another server. Failure screenshots go in `test-results`. You can rerun the timing and browser tests against the same build with `npm test` and `npm run test:site`.

- The browser tests cover the five main routes and privacy page, both themes, accessibility scans, portraits, live 3D, petting, shaking, the four feature demos, the guided tour, sound and mute.
- The suite compares served assets with `shared`, checks page loads for third-party requests, and temporarily interrupts WebGL to verify portrait fallback and recovery.
- Tests check local link destinations and intercept `mochi://` launches so the installed app stays untouched. The suite checks Microsoft link origins. Open those external links separately to verify their destinations.
- Before a release, also try the site on a phone. Check touch rotation, scrolling and speaker volume. The mobile tests use WebKit emulation and verify browser audio events.

## Prepare a hosted preview

Use the [Next.js Node.js server](https://nextjs.org/docs/app/getting-started/deploying#nodejs-server) with Node 24. A clean checkout needs both `website/` and its sibling `shared/` during the build. Set the working directory to `website/` and allow build access to the parent workspace. Include both folders in any build change filters.

| Setting | Value |
| --- | --- |
| Install | `npm ci --include=dev` |
| Build | `npm run build` |
| Start | `npm start` |
| Public beta | Pin the approved GitHub tag and installer in `app/installer.ts` |

Serve the site at the origin root with the Next.js image optimizer available. Check direct visits to `/pets` and `/setup#troubleshooting`. For each beta, verify the public installer against the SHA-256 on GitHub, then update the pinned version, setup copy and exact URLs in `tests/navigation.spec.mjs`. The website needs no account, API keys or analytics.

## Test on an Android phone over USB

Start the production preview with `npm start -- --hostname 127.0.0.1 --port 3000` after building. On a trusted computer with [Android Platform Tools](https://developer.android.com/tools/adb) and one authorized USB device, run the following in a second terminal.

```powershell
adb reverse --no-rebind tcp:3101 tcp:3000
```

After the command succeeds, open [the USB preview](http://127.0.0.1:3101) in the phone browser. This keeps the computer's preview on loopback.

1. Rotate a pet horizontally and scroll the preview vertically. Select **Picked up**, drag and release. Check that the pet lands and responds to another tap.
2. Switch apps and return. Check that a pet or its portrait stays visible. Rotate the phone and check the close and sound buttons.
3. Enable sound, play the XP demo and mute it. Confirm that the replay is silent. Turn on reduced motion and reload to check portrait mode.

When done, [remove the mapping](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/user/adb.1.md) with `adb reverse --remove tcp:3101`. Only remove it if this test created it.

## Check the page

- Move your pointer across the hero. Click the pet about a second apart to cycle through a double hop, spin, bow and wiggle. Turn on the speaker icon to hear the effects. Sound is off on each fresh page load.
- Try a different companion on Home. Use Choose this pet in the gallery to save the website favorite independently of the desktop app.
- Switch between the sun and moon themes and try a narrow viewport.
- Reload with reduced motion enabled. The site should show a still portrait and skip the 3D import. It also uses stills for data saver, low reported memory or CPU capacity, or unavailable WebGL.
- **Download for Windows** links to the public x64 installer. Check the version, file size and test signature link below it.

## Edit the content

Change the product name in `app/brand.ts`. The character named Mochi has its own name in its profile. The homepage and desktop app read the same `../shared/characters` and `../shared/pet-engine` sources. The development and build scripts stage these files automatically. Restart after changing shared files, and keep edits out of generated folders.

A character folder may include a square transparent `portrait.webp` for the cards and low-power fallback. The default is the red panda portrait. A self-contained `model.glb` takes priority over procedural geometry. The site publishes the character assets it uses, so add only files licensed for public distribution.

## Windows handoff

Use **Get this pet** in a gallery preview with the [installed Windows build](../desktop/DISTRIBUTION.md). If the browser cannot launch Mochi, the fallback offers the beta and a setup link alongside the browser favorite.

## Pets gallery

1. Visit [Pets](http://localhost:3000/pets). The six portraits should appear before any GLB request. Open Mochi to load the skinned model.
2. Drag to rotate. Try Walk, then Sit and Sleep. Give Mochi 14 seconds to circle and curl up before choosing Idle to watch the wake-up stretch. Try Happy, Sad and Jump. Select Picked up and drag, then release to test the landing.
3. Open Expressions on Mochi and try the seven moods, plus Neutral. Return to Animations and choose an action. The Expressions tab only appears on compatible models.
4. Enable sound and try an action. Browse the other five profiles and try walking. The gallery loads one live pet at a time.
5. Choose a pet, reload and check the favorite on Home. On mobile with reduced motion enabled, use Enable 3D to opt into the live preview.

[Gallery](../pets.png) · [Preview](../pet-preview.png) · [Phone](../pet-mobile.png)

## Features page

Visit [Features](http://localhost:3000/features) or use the link in the top navigation. These are accelerated examples. They do not save progress or request notification permission.

1. Play the focus demo. Pause, wait a second and resume. The timer should stop while paused, then change from focus to a five-minute break.
2. Play the XP demo and watch level 3 become level 4. Replay to reset.
3. Play the daily streak demo. Thursday gets a check and the count reaches four.
4. Play the reminder demo. At 30 active minutes, Pip suggests a water break.
5. Enable the sound button in the header and replay a demo. The start and completion cues use variations of an original bubble sound. Mute it to stop playback.
6. Switch themes, follow the Home link and come back. Both toggles keep their state during in-app navigation.

The desktop feature list covers actions available in the beta. App recognition is optional. Git events and build results are outside this release.

[Desktop preview](../features.png) · [Dark mode](../features-dark.png) · [Phone preview](../features-phone.png)

## How it works

Open [How it works](http://localhost:3000/how-it-works) from the header or **Try the demo** near the bottom of Home. On a phone, open the menu next to the sound button. Select a numbered step or use **Next step**. Each demo ends on its last frame so you can pause, replay or move on at your own pace.

1. **Download Mochi** shows the Windows download filling up in six seconds. Only the separate **Download for Windows** link downloads the Windows installer.
2. **Choose your pet** lets you click a portrait on the laptop. Try Pip or Ember. The pet stays with you through the tour. Refresh to return to your gallery favorite.
3. **Start a focus session** takes eight seconds to show 25 minutes of focus followed by a five-minute break. Pause, resize the window and resume. The pet should stay visible and the countdown should pick up where it paused.
4. **Level up together** adds 30 example XP to the meter and advances from level 3 to 4. Use **Start over** to return to the first demo. The tour never writes XP or starts a desktop session.

Try the moon and speaker controls. With reduced motion enabled, the player waits for **Play** and displays portraits. To run the timing tests, use `node --test tour.test.mjs` from this folder with Node 24.

## Setup guide

Open [Setup guide](http://localhost:3000/setup) in the main navigation. On mobile, use the menu beside the speaker. The guide uses Pip’s portrait and an illustrated book, so reading the instructions does not load a 3D model.

1. Check that **Download for Windows** points to the approved Windows x64 installer and **Try the demo** opens the walkthrough.
2. Use all four section links. Check the Windows steps and the update instructions for users moving from 0.1.3.
3. In **Troubleshooting** and **FAQs**, focus a question with Tab. Press Enter to expand it and Space to collapse it. Open several answers together and switch themes.
4. Try a narrow phone layout. Check that shortcuts and help links fit, and that **Back to top** returns to the guide heading.
5. In a gallery preview, select **Get this pet**. The fallback link opens [Troubleshooting](http://localhost:3000/setup#troubleshooting). The browser may prompt to open the desktop app.

Keep the instructions aligned with [the Windows build and verification guide](../desktop/DISTRIBUTION.md). Describe the test signature wherever the public beta is offered.

## Check the live release

Run `node tests/public-beta.mjs` from this directory using Node 24 after deploying. It visits the six public pages without signing in and compares the deployed assets, Windows download, digest and update metadata. It never launches the installer. The release packaging script separately verifies the Tauri signature with the pinned public key.
