# Mochi • Windows prototype

Run `npm start` from this folder in PowerShell. On a fresh checkout run `npm ci` first. Development uses Node 24, Rust stable x64 MSVC, Visual Studio C++ Build Tools, and WebView2.

The launcher uses the installed compiler with a Windows SDK extracted from Microsoft NuGet packages in %LOCALAPPDATA%\MochiBuild. It sets paths only for the process it starts. The initial setup needs Internet access and the first Rust compilation can take several minutes. With a full system SDK you can also use `npm run tauri dev` directly.

## Check the window

1. On first launch, click a portrait and drag the preview to rotate. Click Choose. Right-click the desktop pet or press C to reopen. Escape cancels a new preview. Restart to check the last confirmed pet returns.
2. Place a light or dark application behind Mochi. Check for a transparent background, a soft shadow and no frame. Switching to another app should leave Mochi visible.
3. Watch for 15 seconds. Look for breathing, blinks, small head movements, ear twitches and a swaying tail.
4. Click the pet. Try keys 1 through 6 and both arrow keys. Switch quickly and confirm only the last selection remains visible.
5. Press Escape to close. Alt+F4 also works when focused.

This prototype has no dragging or custom click-through. Its 340 × 340 window can intercept clicks. The procedural pet is a stand-in for the final GLB. All character geometry and colors are generated in the app. Only the selected pet ID is saved in local storage. No telemetry is implemented.

## Development

- `npm test` checks all six idle animations, discovery, model parsing, fallback and cleanup.
- `npm run build` checks TypeScript and builds the web frontend.
- `npm run dev` previews the scene in a browser. Only Tauri provides desktop transparency and always-on-top behavior.

The renderer accepts a character factory returning a Three.js group and an update function. Character-specific modeling and animation live in ../shared/pet-engine/pets/placeholders. See the [character guide](../README.md) for model loading and keyboard controls.


## Play and sound

Tap a pet once per second to cycle through a double hop, spin, bow and wiggle. Dragging the chooser preview still rotates it. Sound starts off each launch. Click the speaker in the chooser or press S in the focused app to toggle it. Choose a pet or tap one to hear short bubble effects.
