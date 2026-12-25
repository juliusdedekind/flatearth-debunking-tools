# Gravity Lab

An offline web app for exploring how Einstein’s field equations lead to Newtonian gravity.

## Run offline

Open `index.html` in Edge, Chrome or Firefox. Keep the files in this folder together. All calculations run in the browser, and the illustrations load from disk. No server, npm install or internet connection is required. Only the optional further reading links go online.

For a copy you can move by itself, use `gravity-lab.html`. It has the styles, scripts and images embedded.

## Try it

1. Start with **Black hole** and select **Approach Newtonian limit**. The mass stays fixed as the probe moves farther away and slows down.
2. Select **Earth** and raise the speed. Watch the clock lag change while the hover acceleration stays fixed.
3. Select **Neutron star** and vary the spin to explore frame dragging.
4. Switch on **Curvature** to see the Kretschmann scalar K. The solid circle marks the probe distance r. Each dashed circle represents another factor of ten in distance. Compare colors across presets using the shared logarithmic scale.
5. Switch on **Tides** to watch rings of particles stretch along the radius and squeeze sideways. Pause the motion to compare with the initial circles. Select either overlay’s reading for details.
6. Expand **Show derivation** to follow the equations and vary density and pressure in a separate fluid sample.

**Grid**, **Curvature** and **Tides** work independently. Only the grid is on when the lab opens. Overlay choices stay in place when switching presets. With reduced motion enabled, the rings start paused.

## Edit or host the app

| File | Purpose |
| --- | --- |
| `index.html` | Main page, inline icons and equations |
| `lab.css` | Responsive layout and controls |
| `physics.js` | Presets, constants and calculations |
| `view.js` | Canvas drawing and field grid |
| `lab.js` | Slider controls, readouts, guide and transitions |
| `cosmos.png` | The six illustrations in one local image |
| `gravity-lab.html` | Portable single-file build |
| `tools/build.mjs` | Optional utility to rebuild the portable copy |
| `tools/test.cjs` | Optional calculation and asset checks |

Edit the main files and reload `index.html`. For static hosting, serve the folder with `index.html` as the entry point. Keep `gravity-lab.html` alongside it for the Field guide download.

If you have Node.js 18 or newer, run `node tools/build.mjs` after editing to refresh the standalone copy. Run `node tools/test.cjs` to check the project. Both utilities use only built-in Node.js modules. Neither utility is needed to run the app.

## Scope

The hover comparison and both overlays use the spherical Schwarzschild exterior. The spinning star adds a separate first-order estimate of frame dragging. The grid illustrates the potential scale. The heatmap shows K = 48(GM)²/(c⁴r⁶) in m⁻⁴. The particles illustrate local geodesic deviation with rescaled time and amplitude. Doubling r divides K by 64 and the tidal accelerations per metre by 8. The Newtonian limit transition changes the probe settings without simulating an orbit. See **Model & sources** for equations, assumptions and references.
