# Mochi • Windows prototype

Run `npm start` from this folder in PowerShell. On a fresh checkout run `npm ci` first. Development uses Node 24, Rust stable x64 MSVC, Visual Studio C++ Build Tools, and WebView2.

The launcher uses the installed compiler with a Windows SDK extracted from Microsoft NuGet packages in %LOCALAPPDATA%\MochiBuild. It sets paths only for the process it starts. The initial setup needs Internet access and the first Rust compilation can take several minutes. With a full system SDK you can also use `npm run tauri dev` directly.

## Check the window

1. On first launch, click a portrait and drag the preview to rotate. Click Choose. Right-click the desktop pet or press C to reopen. Escape cancels a new preview. Restart to check the last confirmed pet returns.
2. Place a light or dark application behind Mochi. Check for a transparent background, a soft shadow and no frame. Switching to another app should leave Mochi visible.
3. Watch for 15 seconds. Look for breathing, blinks, small head movements, ear twitches and a swaying tail.
4. Click the pet. Try keys 1 through 6 and both arrow keys. Switch quickly and confirm only the last selection remains visible.
5. Move the pointer past the pet and check that its gaze eases toward you. Press W for a turn and walk. A longer walk can include a pause to sniff or check the surroundings. Watch the planted foot against a fixed point in the taskbar.
6. Drag the pet upward and sideways, then release. Check for a swing, fall, compression and recovery. Press Escape to close.

## Try the behaviors

With the desktop pet focused, use these shortcuts.

| Control | What to check |
| --- | --- |
| 1 then W | Mochi drops to all fours, accelerates, slows and turns back. |
| Z | Watch the 13.4-second bedtime sequence. Wait for a twitch, then press Z again or click once to wake. |
| P | Preview a surprise. Try again after it finishes to see a different one. Cursor chases follow the pointer horizontally along the work area. Only pets with a tail chase it. |
| Stroke the head without pressing a mouse button | The eyes close and the pet leans into the stroke. |
| Three quick taps | The pet pouts and turns away. |
| F | Start a local 25-minute session. A small timer appears and the pet sits. A nod and startle may happen after 14–21 minutes. The dance starts the five-minute break. |

During focus, the entire pet window ignores clicks and gives up always-on-top status. To stop early, use Alt+Tab to select Mochi and press F. The timer is held in memory and ends if you close the app or change the pet in a break. Five minutes without interacting with the pet leads to a nap during ordinary desktop use. Automatic activity choices exclude the last selection. Surprises are spaced 90–240 seconds apart after the first one.

Outside focus, the transparent window can still intercept clicks outside the pet. Cursor coordinates are used locally for gaze and dragging. Only the selected pet ID is saved. No telemetry is implemented.

## Development

- `npm test` checks all six idle animations, discovery, model parsing, fallback and cleanup.
- `node art/check.mjs` checks the exported Mochi mesh, weights, clips and foot contact. The test suite also checks procedural foot contact and spring settling.
- `npm run build` checks TypeScript and builds the web frontend.
- `npm run dev` previews the scene in a browser. Only Tauri provides desktop transparency and always-on-top behavior.

The renderer accepts a character factory returning a Three.js group and an update function. Character-specific modeling and animation live in ../shared/pet-engine/pets/placeholders. See the [character guide](../README.md) for model loading and keyboard controls.


## Rig and motion

[Mochi's GLB](../shared/characters/mochi/model.glb) is a skinned prototype generated from the original placeholder with computed weights. The other five characters use procedural poses. **Running `npm run rig` overwrites Mochi's model.glb.** Back up any replacement artwork first.

- Use `Root`, `Hips`, `Spine`, `Chest`, `Neck`, `Head` and `Jaw`.
- Give each of these bones both an `_L` and an `_R` suffix — `Ear`, `Eyelid`, `Eye`, `UpperArm`, `LowerArm`, `Paw`, `UpperLeg`, `LowerLeg` and `Foot`.
- Parent `Tail_01` to Hips and chain through `Tail_07`. The runtime adds gaze and spring offsets after sampling the clips.
- Author walk in place along +Z. Mochi covers 1.0 model unit per 1.2-second cycle. Set a positive numeric `stride` in the first top-level glTF node’s extras for a different distance. Files without this value default to 0.6 units. The clip duration sets the cycle time. Each paw stays down for 60% of the cycle, with quarter-cycle offsets for left hind, left fore, right hind and right fore. The renderer scales time with configured speed and uses the same clock for horizontal travel. Windows rounds positions to physical pixels.
- Bake the transition down into sit and sleep. The player holds the last frame. Include a separate optional `wake` clip starting in the final sleeping pose. Selecting Idle from a settled sleep plays it automatically. Clip changes blend over 0.25 seconds.

[Watch the 34-second movement preview](../mochi-motion.webm)

![Mochi animation samples](../motion-review.png)

## Play and sound

Tap a pet once per second to cycle through a double hop, spin, bow and wiggle. Dragging the chooser preview still rotates it. Sound starts off each launch. Click the speaker in the chooser or press S in the focused app to toggle it. Choose a pet or tap one to hear short bubble effects.
