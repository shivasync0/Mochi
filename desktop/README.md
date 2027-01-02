# Mochi • Windows prototype

[Desktop Play menu, reminders, shake reactions and the animation handoff](MOMENTS.md)

Run `npm start` from this folder in PowerShell. On a fresh checkout run `npm ci` first. Development uses Node 24, Rust stable x64 MSVC, Visual Studio C++ Build Tools, and WebView2.

The launcher uses the installed compiler with a Windows SDK extracted from Microsoft NuGet packages in %LOCALAPPDATA%\MochiBuild. It sets paths only for the process it starts. The initial setup needs Internet access and the first Rust compilation can take several minutes. With a full system SDK you can also use `npm run tauri dev` directly.

[Windows installer, tray controls, bookmarks and verification](DISTRIBUTION.md)

## Play on your desktop

Right-click your pet and select **Play**, or use **Play with your pet…** in the Windows tray. Choose an action to save the displayed pet and height, close the chooser and play it on your desktop. **Back to pets** returns to the chooser without saving.

Mochi has nine **Moments**, 15 **Moves**, nine **Faces** and seven **Rest** options. **Try a shake** plays the reaction hands-free. **Focus · 25 min** starts a real session. Use the speaker and slider for sound. The menu shows only actions supported by the current pet. Unpark your pet in the tray to unlock travel actions.

## Context reactions

Right-click the pet, open **Activity settings → Context reactions** and select a category. Use **Try on desktop** to preview it with detection off. Automatic reactions are opt-in. [Read the Windows test checklist and privacy notes](MOMENTS.md#test-context-reactions-on-windows).

## Browser rehearsal

Run `npm run playroom` from this folder to try a drag, shake or any of the nine moments at [127.0.0.1:1426/?play](http://127.0.0.1:1426/?play). This development page uses a card as the window edge. The public website runs separately on port 3000.

## Check the window

1. On first launch, click a portrait and drag the preview to rotate. Click Choose. Right-click the desktop pet or press C to reopen. Escape cancels a new preview. Restart to check the last confirmed pet returns.
2. Place a light or dark application behind Mochi. Check for a transparent background, a soft shadow and no frame. Switching to another app should leave Mochi visible.
3. Watch for 15 seconds. Look for breathing, blinks, small head movements, ear twitches and a swaying tail.
4. Click the pet. Try keys 1 through 6 and both arrow keys. Switch quickly and confirm only the last selection remains visible.
5. Move the pointer past the pet and check that its gaze eases toward you. Press W for a turn and walk. A longer walk can include a pause to sniff or check the surroundings. Watch the planted foot against a fixed point in the taskbar.
6. Drag the pet upward and sideways, then release. Check for a swing, fall, compression and recovery. Press Escape to close.

## Desktop size

Press C, set **Desktop height**, and choose the pet to save it. Escape discards the change if you already have a pet. The default standing height is 128 logical pixels. The slider runs from 96 to 200. Windows maps logical pixels to physical pixels, so 128 at 150% scaling is about 192 physical pixels. Measuring the window itself includes transparent space for the tail, jumps and timer. Breathing, moving ears and different poses change the visible silhouette.

[Watch the 128 px movement review and follow the test checklist](MOTION.md). The guide includes the animation audit and the next requests for the 3D artist.

## Try the behaviors

With the desktop pet focused, use these shortcuts.

| Control | What to check |
| --- | --- |
| E | Cycle through Mochi’s expressions. In the chooser you can also click the speech bubble. |
| 1 then W | Mochi drops to all fours, accelerates, slows and turns back. |
| Z | Try the four bedtime poses, including the original 13.4-second curl. Press Z again or click to wake. |
| P | Preview a surprise. Try again after it finishes to see a different one. Cursor chases follow the pointer horizontally along the work area. Only pets with a tail chase it. |
| Stroke the head without pressing a mouse button | The eyes close and the pet leans into the stroke. |
| Three quick taps | The pet pouts and turns away. |
| F | Start a local 25-minute session. A small timer appears and the pet sits. A nod and startle may happen after 14–21 minutes. Finish to earn 30 XP for the selected pet and start the five-minute break. The chooser shows its level and the daily streak across pets. |

During focus, the entire pet window ignores clicks and gives up always-on-top status. To stop early, choose End focus / break from the tray or use Alt+Tab to select Mochi and press F. The timer is held in memory and ends if you close the app or change the pet in a break. Mochi naps after five minutes away from the computer. While you are active, the Activity slider sets a gap of 8–20 seconds between action starts. The scheduler avoids recent choices and saves signature moments for roughly every 30–50 eligible minutes.

On Windows the rendered silhouette defines the clickable area outside focus. The tray can lock the entire overlay. Cursor coordinates are used locally for gaze and dragging. The selected pet ID, height, screen preference, parking, click lock and shortcut are saved locally. The task bookmark lives in memory until consumed, cleared or closed. No telemetry is implemented.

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

## Face rig

Use these exact relative morph target names on the facial meshes. Include the names in the glTF mesh's `extras.targetNames`. The player resolves each primitive's target indices independently.

| Area | Target names |
| --- | --- |
| Eyes | `blink_left`, `blink_right`, `eyes_wide`, `eyes_happy` |
| Eyebrows | `brows_up`, `brows_sad` |
| Mouth and muzzle | `mouth_smile`, `mouth_frown`, `mouth_open`, `pout`, `cheeks_puff` |

The shared Three.js player blends expressions in 0.25 seconds. Eye bones handle gaze, jaw rotation accompanies the open mouth, and the ears, head and chest follow the expression. The exported model contains the targets and skeletal clips. The expression presets and random blinks run in the app. The five procedural pets have no facial morph targets yet.

## Play and sound

Space taps about 1.5 seconds apart to cycle through a double hop, spin, bow and wiggle. Dragging the chooser preview still rotates it. Sound starts muted on first launch. The speaker in the chooser and the S key toggle it. Open the sliders in the chooser to adjust the saved volume. Sound pauses in focus and presentation modes. Allow five seconds between sounds.
