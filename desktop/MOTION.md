# How Mochi moves at 128 px

[Watch the 51-second review](../mochi-128.webm). This is a scripted capture from the desktop Three.js renderer, played at 24 fps. The pet stands 128 logical pixels tall. The captions and dots below its feet are review guides. They do not appear in the app. The framing recentres after the walk.

## What looked robotic before this pass

I checked the nine clips and the extra actions against the taskbar-sized silhouette. The most noticeable problems were timing and weight.

| Clip or interaction | What stood out | What changed |
| --- | --- | --- |
| Idle | The same glance and ear motion kept coming back together. | Separate clocks for breath, darts, blinks and flicks. The shoulders follow the gaze and the tail tip catches up last. |
| Walk | The body spun toward the destination immediately. A pause could freeze the upper body too. | Look toward the destination, load one side, then rotate. Breathing can continue while all four feet hold their positions. |
| Sit | The last frame looked frozen. | Hold the seated pose while the chest, head, eyes, ears and tail keep moving. |
| Sleep and wake | A fixed rhythm made the transition stand out. | Ease into a slower breath, stop tracking the pointer in bed and let the existing stretch finish. Keep occasional dream kicks and flicks. |
| Jump | The crouch was there, but the shoulders and ears hardly responded. | Load the chest during the crouch and let ears and tail settle behind it. |
| Picked up and dropped | The recovery looked the same after every fall. | Let the face go from surprise to curiosity. Scale landing compression with impact speed, with an upper limit. |
| Happy and sad | Happy eyes stayed closed. The sad pose arrived all at once. | Open up through the chest and paws, then relax. Let the ears lead the sad expression and the tail trail it. |
| Sniff and survey | Each pause had the same depth and direction. | Vary the nose dip, sideways glance and head tilt. |
| Cuddle and pout | Immediate, repeated reactions. The turn hid the pout. | Delay the response, vary the lean and keep more of the face in view. |
| Sneeze and doze | Surprise appeared all at once and lingered. | Stagger the eyes and ears, then ease into a blink and release. A seated pet stays seated. |
| Peek and dance | Repeated accents made the rhythm predictable. | Change the lean, reach, timing and recovery across takes. |
| Tail chase and tumble | Whole-body rotation exposed the missing paw placements. | Vary the reach, wobble and recovery. True pivot steps and shoulder contact still need clips. |
| Tap hop, spin, bow and wiggle | Every return to an action looked the same. | Vary height, direction, timing or depth. Compress before hopping and counterturn before spinning. |

## Try it on Windows

From the repository root, run `cd desktop`, then `npm start`. Run `npm ci` first on a new checkout. See [Windows prerequisites](README.md). Press **C**, choose Mochi, set **Desktop height** to **128** and confirm. Use a stationary taskbar icon as a reference. At 150% Windows scaling, 128 logical pixels occupy about 192 physical pixels. The transparent window includes space for motion.

1. **Gaze and breathing, 0–3 s and 10–14 s.** Move the pointer from left to right, then hold it still for 20 seconds. The eyes should lead the nose, the chest should arrive last and neither ear should be ticking like a clock. Press **F** to check that the chest keeps moving in a held sit. Use Alt+Tab to select Mochi and **F** to stop early.
2. **Turning and walking, 3–10 s.** Press **W** in both directions. Look for the glance and small weight shift before the turn. Watch a supporting paw against the taskbar as the pet accelerates and slows. A long walk may stop for a sniff or a look around. Breathing should continue through the pause. Windows can round the moving window to the nearest physical pixel.
3. **Expressions, 14–23 s.** Press **E** about three seconds apart to cycle through seven expressions. Look for a tilted head and one raised ear when curious, heavy lids and a yawn when sleepy, puffed cheeks when pouting and a lifted chin when proud. Surprise should widen the eyes, lift the ears, make a small hop and relax. Sadness should travel from ears to brows to head to tail. Happiness should lift the chest and paws with the smile.
4. **Jump, 23–26 s.** Step through the video. The chest loads before takeoff and the ears follow on recovery. For a live comparison, use the Jump button in the website gallery. The tap hops on the desktop are a separate response.
5. **Touch, 26–30 s.** Stroke across the head several times without pressing down. Look for closed eyes and a lean. Tap three times with less than 620 ms between taps to see a pout. Space single clicks at least 1.5 seconds apart for hop, spin, bow and wiggle. Try 12 clicks to see three versions of each. Press **S** to enable sound and check that it starts with the reaction.
6. **Bedtime, 30–51 s.** Press **Z**. Look for the stretch, two circles, curl and slow breathing. Leave the pet asleep for another 30 seconds to see dream movements. Press **Z** to wake. The blink and stretch should finish smoothly.
7. **Pickup and drop.** Drag slowly, reverse direction and let go from two different heights. Compare the swing and the depth of the landing. Grab again during a drop to check that the fall stops. Direct dragging and gravity respond immediately.
8. **Energy and affection.** Compare **W** shortly after a minute-long nap with **W** after about three awake minutes. The tired pet should walk more slowly and blink for longer. Give it a quiet idle period to yawn. After a stroke, wait a few seconds for a small bounce and more frequent looks for attention. These changes build and dissipate in memory. Changing pets or restarting resets them.
9. **Surprises and focus.** Press **P** after each action finishes to sample a sneeze, peek, chase with tumble or tail chase. During a full **F** session, ordinary play should stop. Watch for a seated nod and recovery after 14–21 minutes, then a dance at the 25-minute break. The window should ignore clicks during focus.
10. **Other pets.** Switch with **C**, keep 128 px and repeat the pointer sweep. Watch the antenna on Byte, gills on Noodle, wings on Pip and Ember, and ears and tail on Ziggy. These five use procedural models. The complete facial performance is available on Mochi.

Gestures and single taps use a random 112–243 ms delay before playback, plus frame scheduling. Each of the ten gestures and four tap actions draws three versions before reusing one. The next set cannot begin with the last version just seen. A gesture already embedded in a walk uses the walk's stop timing. Explicit clip controls and previews stay responsive.

Run `npm test`, `node art/check.mjs` and `npm run build` from `desktop`. The tests check the timing order, varied takes, pose recovery, energy, resting paws and walking distance. The model check samples the exported clips. Neither test proves perfect contact during a turn or a real desktop window move.

## Brief for the 3D artist

Please preserve the character's silhouette, neutral face, materials, scale and existing bone names. Deliver a self-contained GLB, the editable source and a contact sheet showing the feet from the side and above. Start with Mochi's [existing skeleton, stride and facial targets](README.md#rig-and-motion). Keep the nine clips `idle`, `walk`, `sit`, `sleep`, `wake`, `happy`, `sad`, `jump` and `picked_up`. The current file has 32 bones and 11 relative facial targets.

| In order of visible impact | Requested work |
| --- | --- |
| Stepping into turns | Supply `turn_left_90`, `turn_right_90`, `turn_180`, `walk_start` and `walk_stop`. Shift over the supporting pair before lifting the inside paw. Replant each foot as the hips travel around it. End starts and begin stops on a documented frame of the walk cycle. |
| Weight on the paws | Parent `ToeFront_L` and `ToeFront_R` under the corresponding `Paw_L` and `Paw_R`. Parent `ToeHind_L` and `ToeHind_R` under `Foot_L` and `Foot_R`. Put each pivot at the toe crease. Paint a soft transition from the main pad into the digits. Include a pad compression shape or joint per paw. Test for a fixed pad through stance and a toe roll on push-off. |
| Shoulder glide | Add `Scapula_L` and `Scapula_R` between `Chest` and `UpperArm_L` or `UpperArm_R`. Animate the blade sliding along the ribs. Keep hoodie volume and paint the sleeve with its upper arm. Check that the cuffs do not stretch or cut through the torso. |
| Spin, chase and recovery | Supply `spin_left`, `spin_right`, `tail_chase_left`, `tail_chase_right`, `tumble_left` and `tumble_right`. Give spins real steps and different inside and outside stride lengths. For rolls, tuck the chin, contact the shoulder first, round the back and catch the weight on the forepaws. Keep the tail clear of the floor. |
| Sniff, sneeze and blink | Sculpt relative targets `nose_wrinkle`, `nostril_flare`, `whiskers_forward`, `squint_left` and `squint_right`. Keep the eyeballs round, wrap lids to the cornea, lift cheeks under a squint and check for intersections at half strength. Preserve the current names for all eleven base targets. |
| Ear tip flexibility | If ear tips must bend separately, add `EarTip_L` and `EarTip_R` under the corresponding ear. Weight the outer third progressively. Leave the root pivot at the skull. |

Provide in-place clips facing +Z, plus root translation and yaw curves and a per-paw list of contact, toe-off and lift frames with the source frame rate. The app currently supplies horizontal travel and yaw. Applying them twice would cause sliding. Check the silhouette at 128 px and the contact points at full resolution. Keep quiet breathing, cursor gaze and random blinks out of newly authored idle tracks so they do not compete with the live layers.

These additions require a future player update for clip selection, root motion and the new joints and targets. In particular, shoulder compensation must move to the scapula when the hierarchy changes. The present pass keeps the original assets. The other five characters need their own skinned models and facial targets for comparable control. Use the same movement names, with anatomy appropriate to each character. Animate Byte's display directly for expressions.
