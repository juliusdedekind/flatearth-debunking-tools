# Gravity Lab

An offline web app for exploring how Einstein’s field equations lead to Newtonian gravity.

## Run offline

Open `index.html` in Edge, Chrome or Firefox. Keep the files in this folder together. All calculations run in the browser, and the illustrations load from disk. No server, npm install or internet connection is required. Only the optional further reading links go online.

For a copy you can move by itself, use `gravity-lab.html`. It has the styles, scripts and images embedded.

## Try it

1. Start with **Black hole** and select **Approach Newtonian limit**. The mass stays fixed as the probe moves farther away and slows down.
2. Select **Earth** and raise the speed. Watch the clock lag change while the hover acceleration stays fixed.
3. Select **Neutron star** and vary the spin to explore frame dragging.
4. Expand **Show derivation** to follow the equations and vary density and pressure in a separate fluid sample.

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

The hover comparison uses the spherical Schwarzschild exterior. The spinning star adds a separate first-order estimate of frame dragging. The grid is a visual aid. The animation changes the probe settings without simulating an orbit. See **Model & sources** for equations, assumptions and references.
