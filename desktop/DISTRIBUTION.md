# Windows beta distribution

The [0.1.4 public beta](https://github.com/shivasync0/Mochi/releases/tag/v0.1.4) is a Windows x64 prerelease signed with the local test certificate. Windows may show an unknown publisher warning. Leave system protections in place if installation is blocked. The release includes a checksum and third-party notices. Users of 0.1.3 need a one-time manual upgrade.

Running the packaging script creates local files only. Publication is a separate step. Keep private keys, local configuration, test packs and test manifests out of Git and the public releases.

## Windows beta channel

1. On the Windows signing machine, run `npm run package:beta` in `desktop`. The local beta pack and updater signing keys are separate from the test keys. The script stops if they are missing or the updater public key differs from `beta-updater.pub`. Back up the beta keys in protected storage. Losing the updater key requires a manual migration.
2. Check the installer certificate, the detached Tauri signature, the signed version and the tampered-file rejection. The package script performs these checks. Record the installer SHA-256 and exact file size.
3. Publish the versioned installer, its `.sig`, `SHA256SUMS.txt` and notices to an explicitly labeled GitHub prerelease. Verify that an anonymous download matches. Preserve the old versioned installers.
4. The separate `windows-beta` prerelease serves [latest.json](https://github.com/shivasync0/Mochi/releases/download/windows-beta/latest.json). Publish only the verified manifest from `target/beta-distribution` there. Its signature authenticates the installer and version. Keep the stable channel separate.
5. In GitHub Actions, run **Check Windows beta installation** on main with the version and SHA-256. It runs on a fresh hosted Windows runner. It upgrades 0.1.3 using the NSIS update switch and verifies the application, protocol registration and removal. A future beta is needed to demonstrate an actual in-app upgrade from 0.1.4.
6. Update the website pins and run the checks in [website/README.md](../website/README.md). Validate the live site with `node tests/public-beta.mjs` from `website` after deployment.

## 1. Desktop controls

From the repository root, run `cd desktop`, then `npm ci` on a fresh checkout and `npm start`. Use the [Windows prerequisites](README.md). Quit any existing Mochi instance before switching between development and an installed build. The second instance forwards a pet link to the first.

- Choose a pet at 128 px. Put an editor behind its transparent corners. Click the corners, then drag the body quickly beyond its original bounds. The corners should let clicks through, and the drag should keep its grip until release.
- Look for the orange paw in the Windows notification area, including hidden icons. Click it to show the tray menu. Toggle **Pass all clicks through**, test a click over the body and select **Unlock pet clicks** from the tray.
- Switch between **Stay here** and **Allow roaming**. Check that parking stops automatic walks. Use **Settings** to reopen the chooser.
- Choose **Move to display**. The menu lists resolution and scaling. Test a second display on the left at 150% scale. Unplug it and check for return to the primary display after the next five-second refresh.
- Use **Ctrl+Alt+H** twice to hide and restore. In **Hide shortcut**, change to **Ctrl+Shift+F12** or disable the shortcut. If another app owns it, the tray remains available.
- Start focus from the tray. Hide for one minute, show again and check that the timer kept counting. Move displays during a session. Use **End focus / break** without switching apps.

## 2. Task bookmark

In the tray choose **Task bookmark** and select **Review the last page**, **Try one problem**, **Run the test** or **Check the fix**. Switch to another app. Reopen the tray and check the next step under **Resume**. Choosing another step replaces the first one.

Use **Resume** outside an active work period to start a new 25-minute session. The bookmark clears when the session starts. It also clears on **Clear bookmark** or quit. This is a reminder. It never runs a command or reads your code. There are no typed notes, accounts or personal task history.

## 3. Build and verify locally

Run from the desktop folder in PowerShell.

```powershell
npm test
npm run build
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\package-test.ps1 -TestOnly
npm run package:test
```

The first native build can take several minutes. The script uses SignTool from the Windows SDK. It creates a non-exportable self-signed **Mochi Local Test Only** code signing certificate in the current user's personal certificate store. It also creates separate test keys for pet packs and updates under `%LOCALAPPDATA%\MochiBuild\test-signing`. These local test keys have no password. Do not distribute them or reuse them for production. The installer is expected to show an untrusted publisher warning. Do not add the certificate to Trusted Roots.

- The build verifies the update signature and version and tests rejection of modified bytes. The NSIS setup and its update signature are in `src-tauri\target\release\bundle\nsis`.
- A signed standalone test copy, test packs and the staged update manifest are in `src-tauri\target\test-distribution`. Everything under target is ignored by Git.
- The app checks for an update at launch and every 12 hours. It uses the official repository's latest release manifest and requires a valid signature bound to the update version. A verified update is downloaded automatically. Use **Restart to update** in the tray outside a session to install it. Development mode does not check for updates.
- Until a newer signed release is published there is no live upgrade to install. A missing or unreachable release leaves the current app in place.

Run the setup file once to install for the current Windows account. After installation, use these checks from the desktop folder to inspect the local signatures and registration.

```powershell
$setup = '.\src-tauri\target\release\bundle\nsis\Mochi_0.1.3_x64-setup.exe'
$app = "$env:LOCALAPPDATA\Mochi\mochi.exe"
Get-AuthenticodeSignature -FilePath $setup,$app |
  Select-Object Path, StatusMessage, @{Name='Signer';Expression={$_.SignerCertificate.Thumbprint}}
(Get-Item 'HKCU:\Software\Classes\mochi\shell\open\command').GetValue('')
npm run package:test -- -VerifyOnly
```

Both files should have the same nonempty test certificate thumbprint. Windows reports the untrusted root on this local build. The URL handler should point at the installed executable with a quoted `"%1"` argument. The final command checks the staged installer signature and version again without rebuilding.

## 4. Website handoff

The per-user NSIS installer registers the `mochi` URL scheme. After installation, try the following in PowerShell with the app closed, then with the first pet still running.

```powershell
Start-Process 'mochi://pet/byte'
Start-Process 'mochi://pet/pip'
```

Only one app should run. A link during a work session waits for the break. Try `mochi://pet/byte?url=ignored` and check the current pet stays unchanged. Links without a canonical lowercase ID are ignored.

From the repository root in another terminal run `cd website`, then `npm ci` on a fresh checkout and `npm run dev`. Open [Pets](http://localhost:3000/pets), select a character and click **Get this pet**. Accept the browser's open-app prompt. **Choose this pet** still saves a favorite in this browser only.

An ordinary web page cannot reliably determine whether this NSIS handler is installed. After a launch attempt it shows an installation fallback. The public beta URL in `website/app/installer.ts` targets the approved prerelease directly, independently of the stable update channel.

## Pack format and trust

The stable release asset path `https://github.com/shivasync0/Mochi/releases/latest/download` supplies additional signed pet packs. The Windows beta updater uses its own manifest address above. Release downloads can redirect to the same repository's release paths and GitHub's HTTPS release asset CDN. A deep link cannot provide an origin, version, file name or command.

The six bundled pets are already installed. Selecting one needs no network. For an absent pet, the native app requests `pet-<id>.mochi`. Each file has a base64 signature line followed by signed version-1 JSON with an ID, config, optional GLB and optional WebP portrait. The build tool reads only those three files from each character folder. Its detached signature is already in the pack. No executable entry point or archive extraction is supported.

Before accepting a pack the app verifies its signature against the embedded pack public key, checks the ID and format, verifies each file's SHA-256 digest, checks size limits and rejects model references to external resources. It rechecks stored packs on startup and a selected GLB before loading. The placeholder code comes from the bundled app. The file limits are 48 MiB for the pack, 32 MiB for the GLB, 1 MiB for the portrait and 16 KiB for config. Only the selected model is instantiated in Three.js.

The approved official host is [shivasync0/Mochi Releases](https://github.com/shivasync0/Mochi/releases). A future stable distribution needs a trusted Windows signing identity, distinct protected production keys, a signed installer and signature, a matching `latest.json` and the desired signed packs. Publish those together only after separate approval. The test channel's keys cannot authenticate production builds signed by different keys.
