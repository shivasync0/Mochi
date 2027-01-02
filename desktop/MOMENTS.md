# Mochi performances and test guide

## Try it on Windows

From `desktop`, run `npm ci` on a fresh checkout and then `npm start`. Quit any older installed copy from the tray first. Windows allows one instance of the app. This project keeps the downloaded installer and development build separate.

Right-click the pet or press **C** while it has keyboard focus, then select **Play**. You can also open **Play with your pet…** from the Windows tray. Choose **Moments**, **Moves**, **Faces** or **Rest**, then pick an action. This confirms the current pet and height and plays the action directly on your desktop. Reopen Play to try another one. The menu includes only supported actions. Unpark your pet in the tray for travel actions. For **Window perch** and **Hide & seek**, leave a floating window with space above it on the pet’s display.

**Try a shake** plays a full reaction hands-free. Try it three times within 30 seconds, waiting for the wobble to finish each time, then stroke the head and repeat. **Focus · 25 min** starts an actual session. End it from the tray to return to Play. Full screen and screen sharing pause previews.

### If nothing happens on Windows

1. Hover over the orange paw in the Windows tray. The updated build shows **Mochi 0.1.3**. If an older instance owns the tray, quit it before running the new installer. Only one instance can be active. An ordinary launch of a second executable leaves the running version in place.
2. Choose the red panda. The other pets have fewer model clips. Return to the floating pet so its activity clock runs. If needed, unlock clicks, allow roaming and end focus in the tray. Leave screen sharing mode on during a call. For testing, use a normal window after the call.
3. Open **Play → Moments → Chai stall**, then **Play → Try a shake**. These play immediately. The automatic scheduler spaces rare moments over 30–50 eligible minutes. Shake reactions require dragging back and forth or using the preview.
4. Choose **Play → Rest → Break reminder**. Reopen it to see the next message. Timed and manual reminders share all seven lines, and only the last line number is saved for rotation. **Done** on a preview preserves active minutes. **Later** requests a five-minute snooze. A real break reminder is due after 30 active minutes by default.

To check Windows detection, maximize a work window with the taskbar visible and reopen **Play**. A Windows “busy” signal on its own should leave the controls available. A window covering the whole display, a full-screen game, presentation mode or a remote session should pause them. Exit full screen and allow a second for the controls to return. Use **Screen sharing mode** in the tray when sharing a tab or an app that Windows cannot identify as a presentation.

Select Mochi. In the chooser, use the sliders icon for Activity, break reminders, volume, mute and screen sharing mode. These choices save on this PC. The default is Normal activity, 30 active minutes and muted sound. Sound uses three original short recordings in `public/effects`. Only one can start in any five-second period.

For developers, **Ctrl+Shift+D** still opens Moment rehearsal while the pet or chooser has keyboard focus. This diagnostic menu also lists unsupported actions as disabled.

## Test context reactions on Windows

Right-click the pet, choose **Activity settings** (sliders), then **Context reactions**. Detection starts off. Pick a row and use **Try on desktop** before enabling it. A preview closes the chooser and uses the displayed pet and size. It does not turn on app detection, consume the automatic cooldown or open another application. Previews that hide the pet bring it back after 2.4 seconds.

For automatic reactions, turn on **Enable on this PC**, select the categories you want, and return to your floating pet. Open the target window in normal windowed mode first. Automatic greetings appear once when a matching window or tab category becomes active, with at least ten minutes between greetings for the same category during a run. Repeatedly switching back to the same open window does not restart a greeting. Full screen can interrupt the five-second bubble or skip it entirely.

| Try this | What to check |
| --- | --- |
| Open Netflix, Prime Video or a player such as VLC | Mochi waves and hides. Close the player or leave the video tab, and the pet returns quietly. |
| Open GitHub or GitHub Desktop | A five-second greeting comes before a walk to the nearest bottom corner. Try the preview twice to check line rotation. |
| Open a code editor | Mochi sits quietly after moving aside. Try a low battery preview separately. |
| Visit Stack Overflow or YouTube | Each site has its own line. Enter full screen to interrupt the greeting. |
| Open Meet or Zoom | Mochi hides without a bubble or sound. Closing the window or leaving the recognized tab restores it. |
| Open a recognized game, such as CS2, Valorant or Minecraft | A windowed start gets a good-luck message. Full-screen launches skip the greeting. |
| Open Word, Google Docs or a PDF | The red panda settles in the corner, raises its paws, puts on glasses and studies. |
| Try low battery or late night | The automatic triggers are 20% or lower on battery power and 11 pm to 5 am local time. Use previews to test without changing the battery or clock. |

Edit the text inside a category. One non-empty line per row gives a rotation. **Restore defaults** restores the built-in messages. Calls are always silent. Disable **Enable on this PC** to stop foreground detection. When only battery or night is enabled, no application name or title is needed.

Matching happens locally in the Windows process. It checks the foreground executable, and only reads a temporary title for browser, hosted app and Java game identification. The app sends no title to the front end, writes no title to disk and never captures the screen or reads page contents. To track a window closing, the detector keeps a handle, process ID and category in memory. It saves only preferences and user-edited lines for this feature.

Recognition depends on app names and available title labels. It cannot reliably identify every game, private tab, background meeting or individual screen share. A tab changing category can look like a closing tab. Use the tray's **Screen sharing mode** before presenting or sharing a tab. That switch pauses sounds, bubbles and play.

## Optional browser rehearsal

From `desktop`, run `npm run playroom`. Open [the local playroom](http://127.0.0.1:1426/?play) while the server is running. The playroom uses the same 128 px Mochi, clips, pointer handling, cooldown, volume and choreography as the desktop. Its boundaries are the page and the instruction card. Windows click-through, monitor handling, screen sharing and app window detection need the native build. Browser preferences stay in this browser.

### Check at 128 px

1. Set the height to 128. Check three or four changes on each Activity setting. Calm schedules 16–20 seconds, Normal 10–20 and Playful 8–13. Travel and direct interaction can delay the next action. The chooser, sleep, quiet mode and focus suspend automatic play. The last four choices are avoided where possible. A restricted pool uses the least recent alternative.
2. In **Play → Moments**, try **Pillow fort**, **Balloon & leaf** and **Chai stall**. Watch for construction, collapse and recovery, then lift, pop and leaf landing, then pouring, an invisible sip and a returning cup. Try clicking through a prop to a window behind it. The props and speech live in a transparent, non-activating window that ignores pointer input.
3. Press **F** halfway through a scene. The props should disappear. End focus with the tray. Watch for the interrupted clip and its props to resume together on the next activity. A completed focus session celebrates during the break. Big actions have higher odds during breaks. A signature becomes due after roughly 30–50 eligible minutes, with a five-minute head start during breaks. Time spent asleep, hidden or in presentation mode is excluded.
4. Try **climb** and **perch**. Grab the pet partway up and let go. Check the fall and landing. Perch uses the top of an eligible window and stops when that edge is no longer available. **Z** alternates sleep and wake. The sleep style rotates. Try **juggle**, **catch leaf**, **dance**, **peek** and the expressions individually.
5. Drag normally, including a small correction. No complaint should appear. Try a fast left-right-left-right movement of at least 30 logical pixels in each direction within 235 ms per stroke and 680 ms for all four. Shake again within 30 seconds. Check the giggle, the seven rotating complaints, flailing limbs, wobble, spinning gold irises and pout. A fast release should keep the bubble readable. Repeat at the top corners of the monitor. A third shake gives a longer sulk. Rub the pet gently to reset the sequence. Check mute and the five-second cooldown.
6. Try **reminder**. Verify that Done dismisses it and that Later waits five active minutes. With no answer it ends after ten seconds. The clock counts recent input, stops counting after a minute of inactivity, and resets after five minutes away or a long suspend. It also pauses the display while clicks are locked. Set reminders to Off to disable automatic prompts.
7. Start a full-screen application, then try the tray's **Screen sharing mode**. Verify no sound, new big action or reminder appears. The app uses the [Windows notification state](https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state), foreground window bounds, remote-session status and [time since input](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getlastinputinfo). Windows may not report a browser tab share or a third-party capture. Turn on screen sharing mode before those calls, or hide Mochi entirely. No keystrokes, window titles, screenshots or input history are saved.

8. Complete a 25-minute focus session. Look for a reward bubble and open the chooser to see 30 XP added to that pet. A level takes 100 XP and any extra carries over. A canceled session earns nothing. Finishing a second session on the same local calendar day gives XP without increasing the daily streak. All pets share the streak. Missing a full calendar day resets it. Close and reopen to check these totals. Only XP totals, the last completion day and streak count are stored for progress.
9. In rehearsal, select Doodle, Rain cloud and Ninja. Check the winking heart fades, the umbrella inverts and the ninja recovers. Check the paper plane and kite cross the chosen display in both directions. For window hide and seek, check that the hidden area lets you click the window. Move or minimize the supporting window during the clip.

Run `npm test` for the behavior and asset tests and `npm run build` for TypeScript and Vite. Use `npm run rig` only when rebuilding the checked-in GLB from the artist source. This overwrites the bundled Mochi model.

## Original model audit

The source file is [Mochi's model](../shared/characters/mochi/model.glb). These are the original desktop triggers before the activity update. The app has no telemetry or historical playback counts.

| Original clip | Seconds | Previous trigger |
| --- | ---: | --- |
| idle | 6 | Loop between actions. The runtime layers blinks and breathing. |
| walk | 1.2 | Loop through travel, pursuit and the tail chase. |
| sit | 2 | Enter focus, then hold the pose. |
| sleep | 13.4 | Once after five minutes without pet interaction, or Z. |
| wake | 3.2 | Once on leaving the completed curled sleep. |
| jump | 1.4 | No automatic desktop trigger. Now in the activity pool. |
| picked_up | 2.4 | Loop during dragging. |
| happy | 2 | No automatic desktop trigger. Now in the activity pool. |
| sad | 2.5 | Pout after three quick pokes. |

## Artist handoff

The model now has **35 clips**. The 26 additions below are separate exported skeletal clips. The source performances are in [encore.mjs](art/encore.mjs) and [stories.mjs](art/stories.mjs). The matching [3D props](src/meshes.ts) are original runtime meshes. An artist replacing the model should retain the names and timings below. Use in-place animation for screen travel. Preserve the existing root, skeleton, shoulder and hip pivots and foot plane. The app drives desktop movement.

| Added clip | Seconds | Animation and props |
| --- | ---: | --- |
| wave | 3.1 | Shift weight, raise one forepaw and wave with a delayed wrist movement. Return to the standing pose. |
| study | 5 | Sit, adjust glasses with the forepaws and lower the gaze. Hold the reading pose. Parent the rigid ReadingFrames group to Head and animate its scale from zero to one. The glasses have zero scale outside the clip. No new morph targets. |
| pillow_fort | 7.2 | Alternate reaching paws, look up, duck at 3.8–4.5 s and peek out. Seven piped cushions including the top beam. |
| balloon_leaf | 8 | Grip, ascend, startle at 3.2 s, hold the leaf at 3.5 s, brace and land near 6.9 s. Balloon, knot, string, fragments, ribbed leaf and two lines. |
| chai_stall | 7.5 | Pour around 2.3 s, serve at 4.2 s, look surprised and accept the cup back at 6.2 s. Awning, wood counter, CHAI sign, teapot, pouring stream, cup and steam. |
| climb / perch | 7 / 6 | Alternate paws, hang, lose grip and recover. Swing legs independently when perched. The screen and window edges are the supports. |
| juggle / catch_leaf | 5.6 / 4.6 | Alternating tosses with a striped ball. Track a fluttering leaf and reach for it. |
| belly_up / tail_hug / sitting_nap | 3.2 / 3.4 / 3.6 | Settle into a supine pose, wrap the tail between the forepaws, or nod to sleep. Hold the last frame. |
| flail / wobble | 1.2 / 2.4 | Loop the arms, legs and seven tail joints while carried. Swing the torso and rotate both eye bones on release. |
| giggle / shy / mischievous | 2.2 / 2.6 / 2.5 | Shoulder bounce, tucked chin and raised paws, then a sideways mischievous look. |
| amazed / sulky / proud | 2.4 / 3.8 / 2.75 | Lift arms and ears, turn away with a pout, or lift the chin and chest. |

### How often the clips play now

The app chooses an action at each eligible interval. These are the configured chances, not observed play counts. Recent actions, parking, window position and available clips affect the choices.

| Group | When it plays |
| --- | --- |
| Small | The usual choice. One of ten actions including `walk`, `happy`, `jump`, `giggle`, `shy`, `mischievous`, `amazed` and `proud`. Sniff and looking around use the existing motion system. |
| Big | A 3.5%, 10.5% or 18% chance per ordinary choice on Calm, Normal or Playful. During a break, those chances rise to 22%, 42% or 58%. The nine possibilities include `climb`, `perch`, `juggle` and `catch_leaf` alongside the existing chase, peek, tail chase, sneeze and dance. |
| Signature | One of the nine eligible signature moments takes priority when due. First after 30–50 eligible minutes, then every 35–50 minutes. Breaks can bring it forward by five minutes. |
| Nap | One of `sleep`, `belly_up`, `tail_hug` and `sitting_nap` per bedtime. Automatic bedtime now requires five minutes of computer inactivity. The original curl has its own `wake` clip. |
| Shake | `flail` loops while shaken. `wobble` plays once on landing. At the third shake in a streak, `sulky` replaces the short pout. No random shakes. |
| Other | `idle`, `sit`, `picked_up` and `sad` retain their contextual triggers in the audit. |

The existing eleven morph targets cover the new expression blends. Keep `blink_left`, `blink_right`, `eyes_wide`, `eyes_happy`, `brows_up`, `brows_sad`, `mouth_smile`, `mouth_frown`, `mouth_open`, `pout` and `cheeks_puff`. No extra target is required for these performances. The GLB includes `Spiral_L` and `Spiral_R` meshes parented to `Eye_L` and `Eye_R`. Keep the meshes at zero scale outside `wobble`. The clip unfolds them at 0.1–0.32 s, rotates the actual eyes and retracts the spirals before the pout at 2.27 s. Byte, Noodle, Pip, Ziggy and Ember still need their own rigged GLBs, facial targets and species-specific performances for model-dependent actions. Use the existing general gestures where available. Never substitute an unrelated clip for a missing one.

### Six additional signature moments

These clips use [shared timing](src/beats.ts). The plane and kite cross the work area. Window hide and seek requires a visible floating window large enough to hide the pet and at least a pet height of space above it. The app clips the drawing and the native hit area at the same edge. No window images are read.

| Clip and duration | Beginning → surprise → ending | Required props or anchors |
| --- | --- | --- |
| doodle · 6.8 s | Draw a heart → it winks → wave as it fades | Pencil grip at the paw, timed stroke path and fading ink |
| window_hide_seek · 7.8 s | Duck behind a window → pop up on the other side → bow | Window silhouette mask, left and right edge anchors |
| kite · 7.9 s | Unwind string → gust pulls the pet → reel it back | Kite, bobbin, tail bows, string attachment at the paw |
| rain_cloud · 7.6 s | Feel a drop → umbrella turns inside out → shake dry | Rain cloud, drops, umbrella with opening and inverted canopy poses |
| paper_plane · 7.9 s | Climb aboard → nosedive → glide to a landing | Folded plane, seat anchor, fold joints and touchdown dust |
| ninja · 6.9 s | Balance → slip → recover with an innocent pose | Planted foot markers and a trailing headband rig |

Keep prop meshes separate from the pet's hit region. Export self-contained data without scripts or external resource references.
