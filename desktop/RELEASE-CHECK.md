# Windows release check

## 0.1.4 public beta

The table below is the pre-change audit. These entries supersede its original findings.

| Feature | Current state | Verification |
| --- | --- | --- |
| Four independent settings switches | Working | On a fresh profile, reminders and big animations start on. Sounds and app reactions start off. Tested saving all four across reload, category master synchronization and retaining a 45-minute interval. |
| Incoming settings from 0.1.3 | Working | Zero-minute opt-outs stay off. Tests keep quiet actions available when jumps, shakes, dances and signature moments are disabled. |
| Windows beta update feed | Working | The installer contains the pinned beta key and dedicated endpoint. Verified the version, installer signature, rejection of changed bytes and public downloads. A real tray upgrade from 0.1.4 to a later release is still untested. |
| Installation, upgrade, second instance and uninstall | Working | [Fresh Windows Server 2025 run](https://github.com/shivasync0/Mochi/actions/runs/53355983533) installed 0.1.3, fetched the 0.1.4 installer named by the feed, checked its hash, ran NSIS in update mode and confirmed both versions launched. It verified file and registry cleanup after the uninstaller child exited. |
| Browser controls | Working | Red panda rotation, animation selection, petting and the flail, wobble and pout sequence. A missing clip hides its shake action. |
| Website setup, feedback, bug reporting and privacy | Working | Versioned download and [setup](https://mochi-desktop-pet.vercel.app/setup), [privacy policy](https://mochi-desktop-pet.vercel.app/privacy), two public GitHub issue links. Posting on GitHub requires sign-in. |

**Remaining limits.** Windows does not trust the local publisher certificate by default. No trust settings were changed. The clean runner used Windows Server, so a fresh Windows 11 installation, a physical second monitor and full-screen games or screen-sharing apps still need hands-on testing. The five simpler pets, future platforms and integrations listed below remain outside this release’s full animation or feature set.

**Release checks.** The desktop suite passed 61 tests and the native suite passed nine. The first clean run read the registry before the NSIS child finished. The passing run waited for both files and both registration entries to disappear, with a 60-second timeout.

**Website checks.** All three timing tests passed. Eighteen of 19 production preview checks passed on the first run. The mobile graphics check expected a playing canvas after the six-second tour step had finished. It now checks the paused frame and replays the demo. Both desktop and mobile WebKit graphics checks passed on rerun. On the public site, Edge downloaded the expected installer and reproduced a shake, release and cuddle. The live test checked six pages, 14 assets, the update feed and SHA-256.

## Starting point · 0.1.3

This inventory covers the shipped app, the planned features that visitors could confuse with it and the public release path. Working means there is implementation and test or inspection evidence for the stated scope. It does not guarantee recognition of every app or testing on every GPU. Broken includes features with missing infrastructure or gaps in an existing control.

| Feature | State | Evidence or limitation |
| --- | --- | --- |
| Choose, rotate, resize and remember a pet | Working | Six bundled choices, 96–200 logical pixels, 128 default. Only the selected model loads. |
| Folder discovery, GLB loading and fallback | Working | Loader tests cover a seventh folder, cancellation, disposal and malformed GLBs. |
| Red panda rig and facial animation | Working | 35 clips. Blink, gaze, breathing, body, tail, ear and emotion tests exercise the exported rig. |
| Dedicated toe roll, paw compression and shoulder blade joints | Not built | The 32-joint GLB has seven tail joints and 11 facial shapes. Dedicated toe, pad and scapula controls and separate turn and stop clips still need [artist work](MOTION.md). |
| Final artwork and full animation library for the other five | Not built | Byte, Noodle, Pip, Ziggy and Ember use simpler procedural characters. |
| Walking, turning, dragging, landing and autonomous pauses | Working | Motion and controller tests cover stance, directional changes, acceleration and release. |
| Mood, energy and layered idle movement | Working | Tests cover fatigue, changing pace, randomized takes, glance order and secondary motion. |
| Petting, poking, shake escalation and forgiveness | Working | Strokes, ordinary drags, rapid reversals, recovery and cooldown tests. Full shake animation requires Mochi. |
| Random activity, naps, waking and focus doze | Working | Simulated hour, recent action history and idle transitions. |
| Perch, climb, peek, dance, chase, juggling and catching a leaf | Working | Requires a supported pet. Window actions require a suitable visible edge. |
| Play menu, expressions, nine signature moments and props | Working | Clip and prop checks, desktop handoff, interruption and resume tests. |
| Always-on-top transparency and click-through | Working | Native window setup and outline tests. Actual edges depend on display scaling. |
| Tray, hide shortcut, quit, monitor selection, parking and click lock | Working | Native handlers and monitor geometry tests. Physical display hot-plug still needs a hardware check. |
| 25/5 focus, reward, XP, levels and streaks | Working | Deadline, suspension, local storage and single award tests. |
| Task bookmark | Working | Tray presets are held in memory until exit. |
| Break reminders, Done, Later and inactive reset | Working | Seven messages, interval selection, ten-second expiry and five-minute snooze tested. |
| Volume, mute, cooldown and quiet periods | Working | Local cues, focus suppression and presentation mode. |
| Low-power portrait and graphics recovery on the web | Working | Portrait fallback, WebGL interruption and recovery tests cover home, gallery and walkthrough. |
| Optional foreground reactions, editable lines and previews | Working | Movie, GitHub, editor, Stack Overflow, YouTube, call, game, study, battery and night categories. Tests use synthetic signals. Recognition is approximate. |
| Automatic detection of every screen share or game | Not built | Manual screen sharing mode covers missed cases. |
| One settings screen with four switches | Broken | Existing controls use different screens, an Off interval and inverted mute. No switch for big animations. |
| Custom pet links and pack verification | Working | Bundled pet selection, official host restrictions, signatures, checksums and file validation. |
| Public catalog of additional downloads | Not built | No public packs. No catalog advertised. |
| Windows installer and guarded second launch | Working | Current-user NSIS, test certificate, single-instance handler and registered protocol. |
| Windows publisher trust | Not built | Only a local test signing certificate is available. |
| Public automatic update path | Broken | The client checks for updates but 0.1.3 has no published manifest. |
| Website previews, pet links, installation and download | Working | 19 production preview checks, anonymous Edge download with matching SHA-256. |
| Explicit web petting and shake controls, privacy page and feedback | Not built | Rotation, clips and tap already exist. |
| Assignment deadlines, exam countdowns, Git and build events | Not built | Recognizing a foreground app does not read repository activity. |
| Accounts, sync, outfits, photo pets, voice, marketplace, Mac and Linux builds | Not built | Excluded from the Windows offering. |

Reproduce the checks from `desktop` with `npm test`, `npm run build` and `powershell.exe -NoProfile -File .\package-test.ps1 -TestOnly`. The native test command uses local test signing material. See [the desktop checklist](DISTRIBUTION.md) for manual Windows checks.
