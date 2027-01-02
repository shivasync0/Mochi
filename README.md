# Mochi

Six animated desktop companions built with Three.js and Tauri for Windows.

[Explore Mochi](https://mochi-desktop-pet.vercel.app) · [Windows setup guide](https://mochi-desktop-pet.vercel.app/setup) · [Beta download and checksum](https://github.com/shivasync0/Mochi/releases/tag/v0.1.4) · [Privacy](https://mochi-desktop-pet.vercel.app/privacy) · [Report a bug](https://github.com/shivasync0/Mochi/issues/new)

## Windows x64 public beta · 0.1.4

Download **Mochi_0.1.4_x64-setup.exe** (3.94 MiB) from the release assets. This beta uses a local test certificate. Windows may report an unknown publisher. If installation is blocked, leave your device protections in place. Install this version once if you have 0.1.3. From 0.1.4, the app checks the Windows beta feed and downloads signed updates. Use **Restart to update** in the tray when ready.

1. Quit any running copy from the orange paw near the clock, then open the installer.
2. Choose the red panda for all 35 animation clips and nine signature moments. The other five pets have simpler animations.
3. Right-click your pet and select **Play**. Use **Activity settings** to toggle sounds, big animations, reminders or app reactions. Sounds and app reactions start off. Recognition runs locally.
4. Choose **Start focus** from the paw menu for a 25-minute session and a five-minute break. Your pet and progress stay on this PC.

Try the [browser demo](https://mochi-desktop-pet.vercel.app/pets). Select Mochi, enable 3D if prompted and drag to rotate. Try **Pet Mochi** and **Shake**, or choose **Picked up** and move quickly from side to side. See the [release audit](desktop/RELEASE-CHECK.md) for the test results and limitations.

## Run from source

From PowerShell in this repository, run the following commands. Skip `npm ci` if dependencies are already installed.

```powershell
cd desktop
npm ci
npm start
```

Click the pet to focus its window. Tap again for different reactions. Press **S** to toggle sounds. Use **←** and **→** to cycle through pets, or jump to one with the number row.

| Key | Pet | Look for |
| --- | --- | --- |
| 1 | Mochi | Ringed tail sway |
| 2 | Byte | Glowing antenna and blinking display |
| 3 | Noodle | Fluttering gills and bobbing flower |
| 4 | Pip | Curious head tilt |
| 5 | Ziggy | Ear flicks and a wagging tail |
| 6 | Ember | Stretching wings |

Press **Esc** to quit. The first launch opens the chooser. Drag the preview to rotate it, tap to play, and confirm to save your selection locally. Right-click your pet or press C to reopen the chooser. Escape cancels changes. In desktop mode the keyboard shortcuts switch and save immediately.

[Windows setup and testing](desktop/README.md) · [Watch Mochi move](mochi-motion.webm)

Try **W** to walk, **P** to play, **Z** to sleep or wake, and **F** for a quiet 25-minute focus session and five-minute break. During focus the window ignores clicks. Use Alt+Tab to select Mochi and press **F** again to stop early.

Set **Desktop height** between 96 and 200 logical pixels in the chooser. The default is 128. For Mochi, click the speech bubble or press **E** to preview the next expression.

![Choose your pet](chooser-size.png)

![Seven expressions and the neutral pose](expressions.png)

## Preview the website

From the repository root, run the following commands in a separate terminal.

```powershell
cd website
npm ci
npm run dev
```

Visit [Home](http://localhost:3000), [Features](http://localhost:3000/features) or [Pets](http://localhost:3000/pets). Open a pet, rotate the model and try the eight actions. Choose this pet saves your favorite in this browser. The Windows app keeps its own selection.

![Homepage](home.png)

[Dark mode](night.png) · [Mobile layout](phone.png) · [Website testing guide](website/README.md)

## Add a character

1. Copy a folder under `shared/characters` to a new folder with a unique lowercase name. The folder name is the ID.
2. Edit `config.json`. Set the display name, species, personality, dialogue, positive scale and walk speed. Set a unique numeric order for keyboard navigation.
3. Put a self-contained, uncompressed `model.glb` beside the config. Use Y up, face +Z and embed textures. The app fits the resting pose to the window and applies the configured scale. Keep the model in place during animations.
4. Restart development or rebuild the app. Character folders are discovered at build time. You can reach character ten and beyond with the arrow keys.

The loader starts the **idle** clip. Use the exact clip names `idle`, `walk`, `sit`, `sleep`, `happy`, `sad`, `jump` and `picked_up`. Add an optional `wake` clip for a gradual return to idle. See the [rig and motion guide](desktop/README.md#rig-and-motion) for joint names and stride length.

For an absent or unreadable model, set `placeholder` to `mochi`, `byte`, `noodle`, `pip`, `ziggy` or `ember`. Unknown placeholders use Mochi. No model files are needed for the six built-in pets. Use original or commercially licensed assets only.

The catalog holds profile data and model URLs. Only the selected pet is instantiated. Switching detaches the previous scene and disposes its GPU resources before loading the next. The browser may cache downloaded code and assets.


