# Homepage

From this directory in PowerShell, run `npm ci` once, then `npm run dev`. Open http://localhost:3000. For a production preview run `npm run build` and then `npm start`.

## Check the page

- Move your pointer across the hero. Click the pet for a bounce and a line from its profile.
- Use Meet the pets to pick a different companion. The homepage selection is temporary and independent of the desktop app.
- Switch between the sun and moon themes and try a narrow viewport.
- Reload with reduced motion enabled. The site should show a still portrait and skip the 3D import. It also uses stills for data saver, low reported memory or CPU capacity, or unavailable WebGL.
- Coming soon is disabled. There is no email form, tracking script or download.

## Edit the content

Change the product name in `app/brand.ts`. The character named Mochi has its own name in its profile. The homepage and desktop app read the same `../shared/characters` and `../shared/pet-engine` sources. The development and build scripts stage these files automatically. Restart after changing shared files, and keep edits out of generated folders.

A character folder may include a square transparent `portrait.webp` for the cards and low-power fallback. The default is the red panda portrait. A self-contained `model.glb` takes priority over procedural geometry. The site publishes the character assets it uses, so add only files licensed for public distribution.
