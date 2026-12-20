# Rainbow Optics

Explore why a rainbow looks like an arc and how the second bow reverses the colors.

## Run it

1. Extract the whole ZIP.
2. Open **index.html** in a current desktop browser. The model works offline without installing packages or starting a server.
3. To edit it, open the **rainbow-optics** folder in VS Code or another editor. Save your changes and reload the browser.

For a single file you can move to another device, open **dist/rainbow-optics.html** in a browser that runs JavaScript. Some mobile file viewers disable scripts. That copy contains all four images, the styles, and the simulation.

## Try these settings

- **Single** — At 12° solar elevation, the red crown is about 30° above the horizon. Increase the elevation to 42° and the primary disappears below the horizon.
- **Double** — Return to 12°. The inner and outer red edges peak at about 30° and 39°. Move closer to the rain. Watch the distance and height shrink in the side diagram while the angles in the eye view hold steady.
- **Rain intensity** — Set it to zero to remove the arcs. The droplet inset remains available to explain the selected reflection order.

The tertiary scenario is disabled while its presentation is being revised. To enable it for development, set `tertiaryEnabled: true` in `src/config.js` and rebuild the offline copy.

## Project files

| Path | Edit here to change |
| --- | --- |
| `index.html` | Page structure, controls, slider ranges and initial values |
| `src/optics.js` | Cone geometry, angular limits and the light path through a spherical droplet |
| `src/config.js` | Feature switch for the tertiary scenario |
| `src/app.js` | View selection, spectral colors, ray overlays, panorama and canvas rendering |
| `src/styles.css` | Responsive layout, typography and light/dark themes |
| `assets/` | Local WebP images of the prairie, storm, observer and Sun |
| `tests/optics.test.js` | Geometry, refraction, reflection, color order and file checks |
| `scripts/build.js` | Offline single-file export |
| `dist/rainbow-optics.html` | Generated snapshot. Rebuild after editing the source. |

## Test and export

From the project folder, use Node.js 18 or later. No package installation is needed.

```sh
node tests/optics.test.js
node scripts/build.js
```

The equivalent npm commands are `npm test` and `npm run build`. The build replaces the generated snapshot and leaves the source files alone. The tests check 164,451 sightlines across the available observer distances, Snell’s law at entry and exit, internal reflection angles and the order of the colors. Check the visual layout separately by resizing the browser and switching between modes.

## Model notes

For a bow centered opposite the Sun, the top of a color band lies at elevation θ − α, where θ is the angular radius and α is the Sun’s elevation. A vertical rain curtain a horizontal distance D away meets that central sightline at height D tan(θ − α) relative to the eye. The model approximates eye level as ground level. Angles in the interface are in degrees. The geometry functions use radians.

The side view overlays parallel incident rays and paths to the observer on a compressed view of the rain curtain. The hiker is enlarged for visibility. The solar disk appears only in the observer’s sunward views. The disabled triple mode assumes illuminated drops on both sides of the observer. Its panorama unwraps the sky, so shapes near the zenith can stretch.

The scene uses generated photorealistic backgrounds. The bows are calculated overlays. Color intensity, glare, apparent disk size and rain strength are illustrative. The third bow is enhanced by default. The droplet diagram uses a fixed local orientation to keep the internal reflections legible.

For background on the third bow, see Grossmann, Schmidt and Haussmann, [Photographic evidence for the third-order rainbow](https://doi.org/10.1364/AO.50.00F134), *Applied Optics* (2011).
