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

## Follow the Newtonian limit

**Animated** is the default in **From Einstein to Newton**. Start the black hole demonstration to bring the calculations into view. As each check turns green, the corresponding factors flip away with a brief flash. Reverse a slider to bring them back. **Static** keeps the full equations visible at the same settings. With reduced motion enabled, the expressions change instantly without flashes.

Follow the numbered arrows and the matching lines of algebra beneath them. **Replay** repeats a completed sequence at the current probe settings. The intermediate equations stay visible for comparison. Static mode and reduced motion hide the replay controls.

1. **From Einstein to Poisson.** Watch T₀₀ become ρc² and ½g₀₀T become ½ρc². Their difference halves the source term. In a weak, steady field, R₀₀ becomes ∇²Φ/c² to leading order. Both sides contain the same denominator c², leaving ∇²Φ = 4πGρ at this order.
2. **From Poisson to Newton.** Slow motion selects the leading term of the geodesic equation. Once the field is also weak, Γⁱ₀₀ becomes ∂ᵢΦ/c² to leading order. The c² factors cancel, giving **a** = −∇Φ. Integrating Poisson’s equation over a sphere enclosing the mass cancels a common 4π and gives the inward force magnitude GMm/r².

For **Black hole**, **Demo speed** starts at ¼× (11.2 seconds). At the default settings, watch the gravity factors flip away around 5.8 seconds and the motion factor around 9.1 seconds. Each flip takes 1.68 seconds. Select ½× (5.6 seconds) or 1× (the original 2.8 seconds) before or during playback. The speed changes how long each step takes. It leaves the path, checks and predictions unchanged. Other presets and manual adjustments keep their original timing. The speed control is hidden when reduced motion is enabled.

| Condition | What changes in Animated mode |
| --- | --- |
| Weak field, GM/(rc²) < 0.001 | The Poisson equation appears. The gravity factor in the clock rate and its reciprocal in the hover acceleration approach 1 and drop out. |
| Slow motion, (v/c)² < 0.001 | The motion factor in the clock rate drops out. The required acceleration to hover stays the same. |
| Both conditions hold | The clock rate simplifies to approximately 1. The final step shows Newton’s force law for the spherical exterior. |
| Zero pressure in the separate fluid sample | The multiplier 1 + 3w equals 1. The first nonzero pressure setting restores it, with 3w = 1/300. |

The checks use unrounded values. They illustrate small expansion parameters, so the actual error depends on the quantity measured. The ≈ sign marks a simplification that drops a nonzero correction. The numerical results always include the corrections. Select **Show derivation** to see the full calculations on narrow screens.

To check the starting values, choose **Black hole** and **Reset**. At three Schwarzschild radii and v = 0.35c, the clock rate is √[(2/3)(1 − 0.35²)] ≈ 0.764853. The hover acceleration is √(3/2) times the Newtonian prediction, about 22.47% higher. Set speed to zero first. Only the motion factor should disappear. The gravitational correction remains until you move beyond 500 Schwarzschild radii.

The probe checks determine when to illustrate these steps. Moving the probe leaves the source unchanged. The local model sets Λ to zero from the outset. Slow matter and negligible pressure are assumptions in the source derivation. The exterior of a black hole can be weak at the probe even though the source is highly relativistic. The crossed-out factors cancel by algebra at the order shown.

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
| `tools/browser.cjs` | Optional offline interaction checks with Playwright |

Edit the main files and reload `index.html`. For static hosting, serve the folder with `index.html` as the entry point. Keep `gravity-lab.html` alongside it for the Field guide download.

If you have Node.js 18 or newer, run `node tools/build.mjs` after editing to refresh the standalone copy. Run `node tools/test.cjs` to check the project. Both utilities use only built-in Node.js modules. Neither utility is needed to run the app.

For optional browser checks, make the Node.js `playwright` package available (for example, `npm install --no-save --package-lock=false playwright`). Run `node tools/browser.cjs --chrome` with installed Chrome, or install Chromium with `npx playwright install chromium` and run `node tools/browser.cjs`. Setup may require a download. The checks open both local pages with the network disabled and cover the equation modes, substitution order, keyboard replay, controls, narrow layout and reduced motion.

To regenerate `probe-maps.js` from the two JPEGs in `../flat-earth-moon-face/assets/`, run `node tools/build.mjs --refresh-maps` from this folder. The normal build uses the local embedded copies.

## Scope

Probe view uses a stationary camera at the selected radius with a fixed 110° vertical field of view. For Earth, the Moon and the Sun, the angular diameter is 2 arcsin(R/r). Altitude is the difference in radii r − R. At contact the body spans 180° and a small illustrative patch supplies surface detail. The camera accounts for Schwarzschild light bending at the neutron star and shows the black hole’s shadow, including the change of angle inside the photon sphere. Motion affects the clock reading. The camera omits aberration, spin corrections and lensing of background stars.

The Earth and Moon textures reuse the repository’s [Earth](../flat-earth-moon-face/assets/earth.jpg) and [Moon](../flat-earth-moon-face/assets/moon.jpg) maps from [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) and the [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) by Ernie Wright and the LRO science teams. Close-up terrain, clouds, plasma and glow are illustrative. The grid, curvature contours and tidal rings use separate diagram scales in both views. Switch them off for an unobstructed view.

The hover comparison and both overlays use the spherical Schwarzschild exterior. The spinning star adds a separate first-order estimate of frame dragging. The grid illustrates the potential scale. The heatmap shows K = 48(GM)²/(c⁴r⁶) in m⁻⁴. The particles illustrate local geodesic deviation with rescaled time and amplitude. Doubling r divides K by 64 and the tidal accelerations per metre by 8. The Newtonian limit transition changes the probe settings without simulating an orbit. See **Model & sources** for equations, assumptions and references.
