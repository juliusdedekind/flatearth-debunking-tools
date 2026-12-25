# Gravity Lab

An offline web app for exploring how Einstein’s field equations lead to Newtonian gravity.

## Run offline

Open `index.html` in Edge, Chrome or Firefox. Keep the files in this folder together. All calculations run in the browser, and the illustrations load from disk. No server, npm install or internet connection is required. Only the optional further reading links go online.

For a copy you can move by itself, use `gravity-lab.html`. It has the styles, scripts and images embedded.

## Try it

The lab opens in **Overview**. A mint marker locates the probe on a compressed distance scale. Choose **Earth** and switch to **Probe view** to look straight down. Start at the surface and slowly increase **Distance from center**. The altitude above the surface increases as the Earth’s apparent diameter shrinks. Tap the altitude above the scene for the geometry. For a black hole this readout gives the distance in Schwarzschild radii. Empty space has no central reference.

Switch views at any point during the experiments below. The camera choice leaves the probe settings and overlays intact.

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
| `probe.js` | Probe camera, surface projection and close-up textures |
| `probe-maps.js` | Earth and Moon maps embedded for offline canvas access |
| `view.js` | Canvas drawing and field grid |
| `lab.js` | Slider controls, readouts, guide and transitions |
| `cosmos.png` | The six illustrations in one local image |
| `gravity-lab.html` | Portable single-file build |
| `tools/build.mjs` | Optional utility to rebuild the portable copy |
| `tools/test.cjs` | Optional calculation and asset checks |

Edit the main files and reload `index.html`. For static hosting, serve the folder with `index.html` as the entry point. Keep `gravity-lab.html` alongside it for the Field guide download.

If you have Node.js 18 or newer, run `node tools/build.mjs` after editing to refresh the standalone copy. Run `node tools/test.cjs` to check the project. Both utilities use only built-in Node.js modules. Neither utility is needed to run the app.

To regenerate `probe-maps.js` from the two JPEGs in `../flat-earth-moon-face/assets/`, run `node tools/build.mjs --refresh-maps` from this folder. The normal build uses the local embedded copies.

## Scope

Probe view uses a stationary camera at the selected radius with a fixed 110° vertical field of view. For Earth, the Moon and the Sun, the angular diameter is 2 arcsin(R/r). Altitude is the difference in radii r − R. At contact the body spans 180° and a small illustrative patch supplies surface detail. The camera accounts for Schwarzschild light bending at the neutron star and shows the black hole’s shadow, including the change of angle inside the photon sphere. Motion affects the clock reading. The camera omits aberration, spin corrections and lensing of background stars.

The Earth and Moon textures reuse the repository’s [Earth](../flat-earth-moon-face/assets/earth.jpg) and [Moon](../flat-earth-moon-face/assets/moon.jpg) maps from [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) and the [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) by Ernie Wright and the LRO science teams. Close-up terrain, clouds, plasma and glow are illustrative. The grid, curvature contours and tidal rings use separate diagram scales in both views. Switch them off for an unobstructed view.

The hover comparison and both overlays use the spherical Schwarzschild exterior. The spinning star adds a separate first-order estimate of frame dragging. The grid illustrates the potential scale. The heatmap shows K = 48(GM)²/(c⁴r⁶) in m⁻⁴. The particles illustrate local geodesic deviation with rescaled time and amplitude. Doubling r divides K by 64 and the tidal accelerations per metre by 8. The Newtonian limit transition changes the probe settings without simulating an orbit. See **Model & sources** for equations, assumptions and references.
