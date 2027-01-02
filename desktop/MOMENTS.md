# Mochi performances and test guide

## Try it on Windows

From `desktop`, run `npm ci` on a fresh checkout and then `npm start`. Quit any older installed copy from the tray first. Windows allows one instance of the app. This project keeps the downloaded installer and development build separate.

Select Mochi. In the chooser, use the sliders icon for Activity, break reminders, volume, mute and screen sharing mode. These choices save on this PC. The default is Normal activity, 30 active minutes and muted sound. Sound uses three original short recordings in `public/effects`. Only one can start in any five-second period.

**Ctrl+Shift+D** opens Moment rehearsal while the pet or chooser has keyboard focus. If clicks are locked, use the tray to open Settings first. Choose a button to play that action on the desktop. Rehearsal uses the chosen character and size. The menu stays unavailable during a timer. Unsupported model actions are disabled. Rehearsal intentionally bypasses the random schedule. For Perch, leave a floating app window on the pet's display, with enough space above it.

### Check at 128 px

1. Set the height to 128. Check three or four changes on each Activity setting. Calm schedules 16–20 seconds, Normal 10–20 and Playful 8–13. Travel and direct interaction can delay the next action. The chooser, sleep, quiet mode and focus suspend automatic play. The last four choices are avoided where possible. A restricted pool uses the least recent alternative.
2. In rehearsal, try **pillow fort**, **balloon leaf** and **chai stall**. Watch for construction, collapse and recovery, then lift, pop and leaf landing, then pouring, an invisible sip and a returning cup. Try clicking through a prop to a window behind it. The props and speech live in a transparent, non-activating window that ignores pointer input.
3. Press **F** halfway through a scene. The props should disappear. End focus with the tray. Watch for the interrupted clip and its props to resume together on the next activity. A completed focus session celebrates during the break. Big actions have higher odds during breaks. A signature becomes due after roughly 30–50 eligible minutes, with a five-minute head start during breaks. Time spent asleep, hidden or in presentation mode is excluded.
4. Try **climb** and **perch**. Grab the pet partway up and let go. Check the fall and landing. Perch uses the top of an eligible window and stops when that edge is no longer available. **Z** alternates sleep and wake. The sleep style rotates. Try **juggle**, **catch leaf**, **dance**, **peek** and the expressions individually.
5. Drag normally, including a small correction. No complaint should appear. Try a fast left-right-left-right movement of at least 30 logical pixels in each direction within 235 ms per stroke. Shake again within 30 seconds. Check the giggle, the rotating complaints, flailing limbs, wobble, turning eyes and pout. A third shake gives a longer sulk. Rub the pet gently to reset the sequence. Check mute and the five-second cooldown.
6. Try **reminder**. Verify that Done dismisses it and that Later waits five active minutes. With no answer it ends after ten seconds. The clock counts recent input, stops counting after a minute of inactivity, and resets after five minutes away or a long suspend. It also pauses the display while clicks are locked. Set reminders to Off to disable automatic prompts.
7. Start a full-screen application, then try the tray's **Screen sharing mode**. Verify no sound, new big action or reminder appears. The app uses the [Windows notification state](https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state), foreground window bounds, remote-session status and [time since input](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getlastinputinfo). Windows may not report a browser tab share or a third-party capture. Turn on screen sharing mode before those calls, or hide Mochi entirely. No keystrokes, window titles, screenshots or input history are saved.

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

The model now has **27 clips**. The 18 additions below are separate exported skeletal clips. The source performances are in [encore.mjs](art/encore.mjs). The matching [3D props](src/props.ts) are original runtime meshes. An artist replacing the model should retain the names and timings below. Use in-place animation for screen travel. Preserve the existing root, skeleton, shoulder and hip pivots and foot plane. The app drives desktop movement.

| Added clip | Seconds | Animation and props |
| --- | ---: | --- |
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
| Signature | One of `pillow_fort`, `balloon_leaf` and `chai_stall` takes priority when due. First after 30–50 eligible minutes, then every 35–50 minutes. Breaks can bring it forward by five minutes. |
| Nap | One of `sleep`, `belly_up`, `tail_hug` and `sitting_nap` per bedtime. Automatic bedtime now requires five minutes of computer inactivity. The original curl has its own `wake` clip. |
| Shake | `flail` loops while shaken. `wobble` plays once on landing. At the third shake in a streak, `sulky` replaces the short pout. No random shakes. |
| Other | `idle`, `sit`, `picked_up` and `sad` retain their contextual triggers in the audit. |

The existing eleven morph targets cover the new expression blends. Keep `blink_left`, `blink_right`, `eyes_wide`, `eyes_happy`, `brows_up`, `brows_sad`, `mouth_smile`, `mouth_frown`, `mouth_open`, `pout` and `cheeks_puff`. No extra target is required for these performances. For a graphic spiral-eye look, supply separate spiral iris meshes parented to `Eye_L` and `Eye_R`. The current clip rotates the actual eyes. Byte, Noodle, Pip, Ziggy and Ember still need their own rigged GLBs, facial targets and species-specific performances for model-dependent actions. Use the existing general gestures where available. Never substitute an unrelated clip for a missing one.

### Six later moments

Only the first three signature moments are implemented. These are proposed deliverables for the next batch. They are absent from playback and the test menu.

| Proposed clip | Beginning → surprise → ending | Required props or anchors |
| --- | --- | --- |
| doodle | Draw a line → drawing wiggles → wave as it fades | Pencil grip at the paw, timed stroke path and fading ink |
| window_hide_seek | Duck behind a window → pop up on the other side → bow | Window silhouette mask, left and right edge anchors |
| kite | Unwind string → gust pulls the pet → reel it back | Kite, bobbin, wind ribbons, string attachment at the paw |
| rain_cloud | Feel a drop → umbrella turns inside out → shake dry | Rain cloud, drops, umbrella with opening and inverted canopy poses |
| paper_plane | Climb aboard → nosedive → glide to a landing | Folded plane, seat anchor, fold joints and touchdown dust |
| ninja | Balance → slip → recover with an innocent pose | Planted foot markers and a trailing headband rig |

Keep prop meshes separate from the pet's hit region. Export self-contained data without scripts or external resource references.
