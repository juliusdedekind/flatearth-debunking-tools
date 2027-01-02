# Lake Laser Lab

[Open the standalone lab](Laser_Experiments.html) · [Field records](docs/README.md) · [Gap analysis](docs/GAP_ANALYSIS.md) · [Implementation plan](PLAN.md)

**How could the camera see the laser?** Take a reported direct sighting as
given. Keep both instruments in place and try to connect them with straight
light. Then change one assumption. The lab compares nine observations at
Lake Balaton, IJsselmeer and Great Salt Lake on two idealized water surfaces.

Download `Laser_Experiments.html` and open it directly in a modern browser.
The one file works offline, including the station map, data, calculation worker,
plots, 3D renderer, font and exports. Only external links need a connection.
If WebGL 2 is unavailable, use the sections and tables. If workers are
unavailable, the browser runs the same solver in short batches.

## Repeat the opening experiment

1. Start on **M6** or select **Walkthrough**. [FECORE p. 85](docs/markdown/fecore.md#page-85)
   reports blue light at Kornwerderzand at 02:19 local time on 22 April 2018.
   The source at Enkhuizen was 2.92 m above water and the camera 1.50 m.
   The coordinate range is 40,142.667 m. The report gives 40.14 km.
2. **Find a path to the camera** lets each model solve for the launch
   elevation. On the plane the straight ray clears the water. On the sphere
   the same endpoints require a chord through water. The ray stops at first
   contact. The dashed extension is a geometric construction.
3. **Try a bent path** keeps the endpoints on the sphere. The illustrative
   short arc at `k = 0.95` clears the water by **0.549 m** at **24.579 km**
   from the laser. Set `k = 0.90` to see a strike. Select **Restore straight
   light**. The field report stays the same throughout.
4. Choose **Test a fixed aim** and **Launch level**. Both straight rays miss.
   Next, return to **Find a path to the camera** and select **Use this aim**
   on the plane. All four models now use the plane solution, including its
   unrounded elevation `atan((b − a)/D)`. The plane ray reaches the camera
   center. The sphere ray passes **126.468 m above** it.

These three distances answer different questions for the original M6 sphere.

| Quantity | Result | How to reproduce it |
| --- | --- | --- |
| Midpoint obstruction | 29.407 m | Intersect the endpoint chord with the radial line at half the surface range. Measure downward from water. |
| Receiver shortfall | 89.454 m | Extend the grazing tangent from the source to the far vertical. Subtract the 1.500 m camera height from 90.954 m. |
| Level launch height | 129.388 m | Evaluate `(R + a) / cos(D/R) − R`. This is 127.888 m above the camera. On the plane the ray is 2.920 m above water, 1.420 m above the camera. |

The reported sighting challenges straight propagation over a smooth sphere
at those heights. To go further, one needs evidence about which paths the
air allowed. A fitted arc or an assumed temperature inversion can demonstrate
a possible connection. Neither establishes the conditions that night.

## Station map

Choose a **Field record** to fit both stations. The arrow runs from the
laser to the camera. Its label gives the WGS84 distance between their
coordinates. The report lists the team's own distance separately. Changing
the range or a height in **Inspect assumptions** leaves the map unchanged.

- Drag to pan. Use the wheel, pinch or **+** and **−** to zoom. The buttons
  zoom around a selected station. **Fit both stations** restores the route.
- With keyboard focus on the map, use the arrow keys, **+**, **−** and
  **Home**. Tab to a marker and press **Enter** or **Space** to select it.
- Select either icon or its name for the recorded coordinates and instrument
  height above water. M3 and M5 show both camera heights. Utah's heights
  are approximate. **Open in Google Maps** sends the coordinates to Google
  only when followed. The embedded map works without that link.

Try **M1**, then **M2**. In M1 the laser is at Siófok pier (1.50 m) and
the camera at Balatonvilágos (1.60 m). In M2 the laser is at Balatonvilágos
(2.20 m) and the camera at Siófok pier (1.60 m). The arrow reverses and
the coordinate distance stays **11.904 km**. These are separate reports.
The arrow indicates the direction of the sighting. It cannot determine the
path through the air.

## Inspect the evidence

Use the source button beside a field record for coordinates, direction,
time basis, equipment, weather and page or video locators. **Check the
method** connects each claim about aim, air, beam width and reversal to a
test. The arithmetic check of FECORE's single interface uses the reported
distance and converts degrees to radians. It cannot bound a whole path.

- **M1–M2** reverse the Balaton route. The direction of each observation
  matters. The [data review](docs/GAP_ANALYSIS.md) explains the coordinate
  and heading discrepancies.
- **M3–M7** include two conflicting camera heights. On M3, switching from
  1.20 to 1.10 m changes straight-ray shortfall from 17.005 to 17.105 m.
  On M5, 1.60 to 0.85 m changes it from 10.924 to 11.674 m. M6 and M7 use
  the same stations at different times. On M6 the 2 m caption says 11.6 °C
  and the display appears to read 10.9 °C. The 9.0 and 8.3 °C readings
  refer to separate towns. They cannot supply a vertical gradient.
- **UT-N and UT-S** have distinct transmitters, approximate 5 ft heights
  and unknown flash times. The phone timestamp belongs to a location
  photo. Enter an assumed wavelength before using Ciddor air.
- The [2016 boat trial](docs/METABUNK_2016.md) is separate. Uncertain file
  pairings preclude using it as a tenth preset. These records also lack
  the unsuccessful trials needed to infer a detection rate.

**Inspect assumptions** changes the calculation. **Reset view** changes
framing only. Each record keeps its edits while the page is open. **Reset
run** restores the original setup and **Undo** can bring the edits back.
Use **Save & share** to keep a comparison across sessions.

## Explore the comparison

- **Compare** lets you display any two cells from the sphere/plane and
  straight/selected-model table. Pick an active cell to swap them. Expand
  **Path details** to inspect multiple arrivals, search limits and reverse
  residuals. **Reverse path** launches through the same stationary air.
- **Profiles** links a marker to both sections, graphs and numerical samples.
  The distance control advances in 1% increments. A stopped path has no
  downstream measurements. **3D view** offers orbit, source, receiver and
  impact cameras. Both panels share framing controls. The apparent scale
  of rigs and the vertical exaggeration help inspection and never set aim.
- **Sensitivity** varies one input for one cell. It starts at 13 values and
  refines transitions in status or arrival count up to five times. Gaps
  represent unavailable results. A sweep can miss a narrow transition.
- **Beam & camera** shows a virtual board at the receiver. Under fixed aim
  the vertical and right offsets are relative to the camera center. A ray's
  radial height above spherical water can differ from its board height when
  the ray travels sideways.
- **Save & share** writes versioned JSON or a `#lab=` fragment for another
  copy of the same file. Loading validates the settings and recalculates
  results. CSV includes each path's samples, endpoint, units, limits and
  assumptions. Empty values are unavailable. The PNG always shows both
  labeled sections, even from 3D mode. An optional local image can be
  viewed alongside a section. It stays out of saved and shared settings.
  No registration, lens calibration or quantitative overlay is assumed.

## Model and limits

**Geometry.** [GeographicLib](https://geographiclib.sourceforge.io/html/js/)
computes the WGS84 geodesic distance and initial true bearing at build time
from [station coordinates](docs/derived/Laser_Stations.kml). Choose that
distance or the reported range. Both panels use the same surface distance
`D` and water-relative heights `a` and `b` in metres. Use radial up on a
sphere of radius `R = 6,371,000 m` or parallel up on a plane. The map is
for locating the stations. The surface is smooth, opaque and free of waves,
vegetation, obstructions and geoid corrections. See the [baseline derivations](PLAN.md#geometry-checks-independent-of-the-renderer).

**Illustrative arc.** Positive `k` curves downward. The short circular arc
has signed curvature `k/R` on either surface. At zero it reduces to a line.
The approximate free-aim grazing value on the sphere is
`1 − 2R(√a + √b)²/D²`, or 0.931953 on M6. A value at one point in a real
air profile cannot establish clearance over the route.

**Air.** Under **Inspect assumptions**, open **Air profiles & wavelength**.
Start with **Standard dry air** or **Example inversion**. These select the
physical solver. To test the reference approximation, then select **Bislin
reference** under **Ray model & launch**. Both options accept the same
assumed air columns.

- Standard dry air uses the [standard atmosphere](https://ntrs.nasa.gov/citations/19770009539)
  near-surface values, 15 °C and 101,325 Pa at water, with a −0.0065 K/m
  lapse rate to 1,000 m. The example inversion starts at 15 °C, reaches
  15.7 °C at 5 m and 24.8 °C at 70 m. The editable rows in
  [air.ts](src/air.ts) define both examples. No station readings are fitted.
- Enter 2–24 increasing heights from 0 m up to 2,000 m, spacing at least
  0.01 m. Enter air temperature (−40 to 50 °C) and relative humidity
  (0–100%, saturation over liquid water). Monotone cubic interpolation
  passes through the supplied values. Specify local pressure at a known
  height within each column. A chart's sea-level pressure is a different
  quantity. Integrate hydrostatic pressure in both directions with moist
  density and constant gravity 9.80665 m/s². Require 60–120 kPa throughout.
  Use maximum grid intervals 0.25 m and 0.125 m for refinement.
- The [Ciddor phase index](https://doi.org/10.1364/AO.35.001566) uses
  vacuum wavelength 300–1,700 nm and CO₂ 0–2,000 ppm, default 450 ppm.
  At equal height above water blend temperature, humidity and pressure
  linearly along the route. Assume lateral uniformity and stop at the lower
  profile ceiling. Integrate the [ray equation, Eq. 3](https://amt.copernicus.org/articles/7/4117/2014/amt-7-4117-2014.pdf#page=2)
  `d(nu)/ds = ∇n` in Cartesian coordinates. Only the gradient transverse
  to the ray changes its direction. Both horizontal and vertical gradients
  contribute.
- The [Bislin approximation](https://walter.bislins.ch/bloge/index.asp?page=Simulation+of+Atmospheric+Refraction)
  and its [source](https://walter.bislins.ch/bloge/index.asp?page=Source+Code%3A+Refraction+Simulator)
  provide a separate reference. Interpolate the two horizontal coefficients
  `503 P/T² (0.0343 + dT/dh)` in hPa, kelvin and K/m. Projecting onto the
  transverse direction applies the cosine of local elevation once. Divide
  by the same R on each surface.

**Search and precision.** Solver 1.0.0 uses 48 initial pitch intervals
from −0.35° to +0.35° by default, then 96 with finer pressure and ray steps.
The limits are editable within ±2°, with 16–256 initial intervals. Search
in the route plane, refine near water boundaries and extrema, bracket
surviving connections and trace them back through the original medium.
The adaptive fourth-order Runge–Kutta integrator uses maximum steps of
160 m and 80 m, resolving interior minima and water contacts. A ray gets
up to 12,000 steps. A stopped ray cannot produce a downstream impact.

Refinement checks path count, status, heights and offsets within 0.0005 m,
ranges within 0.5 m and angles within 0.0000005°. The inverse solver also
checks forward and reverse positions and reverse direction. **Unresolved**
flags a limit or unstable result. **No path found in range** describes a
finite search. Very narrow branches or tangencies may escape sampling.
Numerical precision says nothing about the precision of field measurements.

**Beam.** Give an explicit wavelength, apertures in mm and horizontal and
vertical full widths in mrad. FECORE's 0.08 mrad figure is for green.
All nine measured divergences are unknown. **Use illustrative optics**
supplies example values. Pitch is positive up and yaw is positive right.
The camera faces back along the route with an optional elevation and
full angular field. Sample the axis and six elliptical rings of directions
(8 times the ring number), emitter rim points and 11 refinement levels
near the closest surviving sample. These samples represent geometry only.
Their density carries no power information. A missed sample set leaves
unsampled directions open. There is no brightness, diffraction, turbulence,
scattering or photographic detection model.

## Build and verify

Run from `laser-experiments-simulation/` with Node.js 22.12+ and npm.
The first dependency install may need a connection.

```sh
npm ci
npm run check
```

Edit [src/index.html](src/index.html), [style.css](src/style.css) and the
TypeScript modules in [src](src/). The check runs strict type checking,
[model tests](tests/model.ts), a build and an in-memory repeat build checked
byte for byte. Use `npm test` for the model suite or `npm run build` for
packaging alone. The tests include [NIST Table 1](https://emtoolbox.nist.gov/Wavelength/Documentation.asp),
[NIST A32](https://emtoolbox.nist.gov/wavelength/EquationA32.asp), independent
circle geometry, grazing and water contact, asymmetric air, an artificial
three-path duct, independent step refinements and finite-aperture edges.

[scripts/data.mjs](scripts/data.mjs) validates the [CSV](docs/derived/Laser_Observations.csv)
and KML, applies the run directions and checks each vertex. KML altitude
zero supplies no optical height. Archived predictions are reference checks.
The build identifies the dataset from both input files. Review new evidence
before changing them. Update the solver version in [settings.ts](src/settings.ts)
when changing the numerical model or compatibility with saved scenes.

[scripts/build.mjs](scripts/build.mjs) bundles the app and worker with
esbuild. Three.js provides the optional WebGL 2 scene and camera transforms
and accounts for much of the download size. Only the build needs the data
parsers and GeographicLib. Inter and its [OFL notice](assets/INTER-LICENSE.txt)
are local copies from Ship Horizon Lab. The standalone file includes the
notices under **Equations, sources & credits**.

### Offline map data

The [map](src/map.ts) uses the CSV coordinates and ordered KML route,
with names from the [station table](docs/markdown/review.md#page-2).
It projects both the route and the background north up, scaling longitude
by the cosine of the mean station latitude. The scale bar is approximate.
Pan stays within the bundled region. The 2021 shoreline is simplified and
may differ from the waterline during a sighting.

The [local vectors](assets/worldcover.json) come from [Zanaga et al.,
ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221),
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data
(2021) processed by ESA WorldCover consortium. Select the credit on the map
for the key and attribution.

The normal build bundles these vectors directly. To reproduce them, use
Python 3.14 in a separate environment with network access and run the
following commands in this folder. [The extraction script](scripts/worldcover.py)
reads the listed geographic windows from the [project's public tiles](https://github.com/ESA-WorldCover/esa-worldcover-datasets).
It uses the 4× overview for Balaton and 8× elsewhere, fills the unclassified
offshore North Sea area as water, filters small patches and simplifies water,
tree and built-up polygons into SVG paths in grid units. It replaces only
`assets/worldcover.json`. Check its diff before rebuilding the HTML.

```sh
python -m pip install rasterio==1.5.2 shapely==2.2.0 numpy==2.6.0 certifi
python scripts/worldcover.py
npm run check
```

### Browser and archive checks

For browser checks, install Python Playwright and its Chromium browser.
For the separate [evidence check](docs/README.md#reproduction), install
PyMuPDF and GeographicLib in a compatible Python environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python -m pip install PyMuPDF geographiclib
python docs/tools/check.py
```

The [browser test](tests/browser.py) copies only the HTML to a temporary
directory, opens it through `file://` with networking disabled and checks
for requests, errors, stale results and horizontal overflow. Optional
`--engine firefox` and `--engine webkit` runs need the corresponding
Playwright browsers. Screenshots and downloads go to ignored
`.test-output/`. Routine builds never regenerate the evidence archive.

## Verification and open checks

The station map update passed 25 automated tests and offline browser checks
in Chromium, Firefox and WebKit at 1,440 and 320 px. The tests read the
arrowhead direction, check the M1/M2 exchange and compare both markers and
their link destinations against all nine CSV rows. They leave external
links unopened. Chromium also covered emulated pinch and drag, forced colors
and label placement across 25 widths from 320 to 1,920 px.

The original Windows review used Node 26.15.0, npm 11.21.3, Python 3.15.0 with
Playwright 1.65.3 and a separate Python 3.14.11 environment for the archive.
All 23 automated model and data tests and the archive check passed. Offline
browser checks passed on Chromium 159.0.8154.6, Firefox 159.0 and WebKit
27.2. The 1,440 px runs covered all nine records. The 320 px runs used
touch emulation with WebGL and workers disabled. Chromium also exercised
WebGL with software rendering on desktop and at 320 px. The tests used
reduced motion and exercised keyboard input, recovery, beam sampling,
sweep cancellation, saved settings, CSV and PNG.

Human first-use testing, a full keyboard and screen-reader walkthrough,
physical touch devices and hardware GPU coverage remain open. For the
[acceptance review](PRODUCT_REQUIREMENTS.md#acceptance-checks), give M6 to a
new reader without coaching. Ask them to identify the blocked construction,
the assumption about straight light and the limit of the bent-path example.
Repeat the M5 height change, source inspection and invalid-profile recovery
with assistive technology and a physical touch screen.
