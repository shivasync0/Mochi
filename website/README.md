# Mochi website

From this directory in PowerShell, run `npm ci` once, then `npm run dev`. Open http://localhost:3000. For a production preview run `npm run build` and then `npm start`.

## Check the page

- Move your pointer across the hero. Click the pet about a second apart to cycle through a double hop, spin, bow and wiggle. Turn on the speaker icon to hear the effects. Sound is off on each fresh page load.
- Use Meet the pets to pick a different companion. The homepage selection is temporary and independent of the desktop app.
- Switch between the sun and moon themes and try a narrow viewport.
- Reload with reduced motion enabled. The site should show a still portrait and skip the 3D import. It also uses stills for data saver, low reported memory or CPU capacity, or unavailable WebGL.
- Coming soon is disabled. There is no email form, tracking script or download.

## Edit the content

Change the product name in `app/brand.ts`. The character named Mochi has its own name in its profile. The homepage and desktop app read the same `../shared/characters` and `../shared/pet-engine` sources. The development and build scripts stage these files automatically. Restart after changing shared files, and keep edits out of generated folders.

A character folder may include a square transparent `portrait.webp` for the cards and low-power fallback. The default is the red panda portrait. A self-contained `model.glb` takes priority over procedural geometry. The site publishes the character assets it uses, so add only files licensed for public distribution.

## Features page

Visit [Features](http://localhost:3000/features) or use the link in the top navigation. These are accelerated examples. They do not save progress or request notification permission.

1. Play the focus demo. Pause, wait a second and resume. The timer should stop while paused, then change from focus to a five-minute break.
2. Play the XP demo and watch level 3 become level 4. Replay to reset.
3. Play the daily streak demo. Thursday gets a check and the count reaches four.
4. Play the reminder demo. At 4 PM, Pip reminds you about a lab report due in one hour.
5. Enable the sound button in the header and replay a demo. The start and completion cues use variations of an original bubble sound. Mute it to stop playback.
6. Switch themes, follow the Home link and come back. Both toggles keep their state during in-app navigation.

Developer reactions to Git, builds and test results are marked Coming soon.

[Desktop preview](../features.png) · [Dark mode](../features-dark.png) · [Phone preview](../features-phone.png)
